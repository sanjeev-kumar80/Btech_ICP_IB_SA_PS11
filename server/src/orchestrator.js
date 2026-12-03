import mongoose from "mongoose";
import { z } from "zod";
import Contact from "./models/Contact.js";
import Owner from "./models/Owner.js";
import VoiceNote from "./models/VoiceNote.js";
import { analyze } from "./pipeline/analyze.stub.js";
import { decide } from "./pipeline/decide.stub.js";
import { processAnalysis } from "./pipeline/apply.stub.js";

const intents = [
  "ADD_CREDIT",
  "PAYMENT_RECEIVED",
  "ADD_DEBIT",
  "PAYMENT_MADE",
  "QUERY_BALANCE",
  "LIST_DUES",
  "ADD_CONTACT",
  "UNDO_LAST",
  "UNKNOWN"
];

const jobSchema = z.object({
  ownerId: z.string().refine(mongoose.isValidObjectId, "A valid ownerId is required"),
  waMessageId: z.string().trim().min(1).max(200),
  from: z.string().trim().min(1).max(100),
  kind: z.enum(["TEXT", "VOICE"]),
  text: z.string().optional(),
  audioPath: z.string().optional(),
  receivedAt: z.coerce.date().default(() => new Date())
});

const analysisSchema = z.object({
  transcript: z.string(),
  sttConf: z.number().min(0).max(1),
  llm: z.object({
    intent: z.enum(intents),
    name: z.string().nullable(),
    amountRupees: z.number().nullable(),
    note: z.string().nullable(),
    phone: z.string().nullable(),
    confidence: z.number().min(0).max(1)
  }),
  parserAmountPaise: z.number().int().positive().nullable(),
  latencyMs: z.object({
    stt: z.number().nonnegative(),
    llm: z.number().nonnegative()
  })
});

const resultSchema = z.object({
  status: z.enum(["APPLIED", "AWAITING_CONFIRMATION", "FAILED"]),
  replyText: z.string().min(1),
  action: z.unknown().optional()
});

const normalizeText = (value) => value
  .normalize("NFKC")
  .toLowerCase()
  .replace(/[^\p{L}\p{N}\s]/gu, "")
  .replace(/\s+/g, " ")
  .trim();

const parseTextAmountPaise = (text) => {
  const scaledAmount = text.match(/(?:₹|rs\.?\s*)?(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(k|thousand|hazaar|हज़ार|lakh|लाख)?/i);
  if (scaledAmount) {
    const rupees = Number(scaledAmount[1].replaceAll(",", ""));
    const multiplier = /^(k|thousand|hazaar|हज़ार)$/i.test(scaledAmount[2] || "")
      ? 1000
      : /^(lakh|लाख)$/i.test(scaledAmount[2] || "")
        ? 100000
        : 1;
    const paise = Math.round(rupees * multiplier * 100);
    return Number.isSafeInteger(paise) && paise > 0 ? paise : null;
  }
  if (/(?:^|[^\p{L}\p{N}])(?:sau|सौ)(?:$|[^\p{L}\p{N}])/iu.test(text)) return 10000;
  return null;
};

const buildTextAnalysis = (job, contacts) => {
  const text = job.text || "";
  const normalizedText = normalizeText(text);
  const contact = contacts.find((candidate) =>
    [candidate.name, ...(candidate.aliases || [])]
      .some((name) => (` ${normalizedText} `).includes(` ${normalizeText(name)} `))
  );
  const nameFromText = text.match(/([\p{L}\p{N}]+)\s+(?:ke\s+naam(?:\s+pe)?|ko|ne)\b/iu)?.[1] || null;
  const name = contact?.name || nameFromText;
  const parserAmountPaise = parseTextAmountPaise(text);
  const amountRupees = parserAmountPaise == null ? null : parserAmountPaise / 100;
  const intent = /\b(?:payment made|paid to|maine.*(?:diye|bhare))\b/i.test(text)
      ? "PAYMENT_MADE"
      : /\b(?:payment received|jama|wapas|diye|paid back)\b/i.test(text)
        ? "PAYMENT_RECEIVED"
      : /\b(?:debit|khareed|liya)\b/i.test(text)
        ? "ADD_DEBIT"
        : parserAmountPaise != null && name
          ? "ADD_CREDIT"
          : "UNKNOWN";

  return {
    transcript: text,
    sttConf: 1,
    llm: {
      intent,
      name,
      amountRupees,
      note: null,
      phone: null,
      confidence: intent === "UNKNOWN" ? 0 : 0.9
    },
    parserAmountPaise,
    latencyMs: { stt: 0, llm: 0 }
  };
};

const failedResult = {
  status: "FAILED",
  replyText: "Samajh nahi aaya, dobara bolein",
  action: null
};

export const processJob = async (job, ownerId = job?.ownerId) => {
  let voiceNote;
  let normalizedJob;
  try {
    const input = jobSchema.parse({
      ...job,
      ownerId: ownerId == null ? undefined : String(ownerId),
      kind: typeof job?.kind === "string" ? job.kind.trim().toUpperCase() : job?.kind
    });
    normalizedJob = { ...input, ownerId: new mongoose.Types.ObjectId(input.ownerId) };
    if (normalizedJob.kind === "TEXT" && !normalizedJob.text?.trim()) {
      throw Object.assign(new Error("Text job is missing its message"), { code: "INVALID_JOB" });
    }

    const owner = await Owner.findById(normalizedJob.ownerId);
    if (!owner) throw Object.assign(new Error("Owner not found"), { code: "OWNER_NOT_FOUND" });

    voiceNote = await VoiceNote.findOneAndUpdate(
      { ownerId: normalizedJob.ownerId, waMessageId: normalizedJob.waMessageId },
      {
        $setOnInsert: {
          ownerId: normalizedJob.ownerId,
          waMessageId: normalizedJob.waMessageId,
          from: normalizedJob.from,
          kind: normalizedJob.kind,
          status: "RECEIVED"
        }
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    const contacts = await Contact.find({ ownerId: normalizedJob.ownerId })
      .select("name aliases")
      .lean();
    const analysis = analysisSchema.parse(normalizedJob.kind === "VOICE"
      ? await analyze(normalizedJob, contacts.flatMap(({ name, aliases }) => [name, ...aliases]))
      : buildTextAnalysis(normalizedJob, contacts));

    await VoiceNote.updateOne({ _id: voiceNote._id }, {
      $set: {
        transcript: analysis.transcript,
        sttConfidence: analysis.sttConf,
        llmJson: analysis.llm,
        parserAmountPaise: analysis.parserAmountPaise,
        confidence: analysis.llm.confidence,
        status: "PARSED",
        latencyMs: analysis.latencyMs,
        error: ""
      }
    });

    const normalizedName = analysis.llm.name ? normalizeText(analysis.llm.name) : null;
    const matchedContact = normalizedName
      ? contacts.find(({ name, aliases }) =>
        [name, ...aliases].some((candidate) => normalizeText(candidate) === normalizedName))
      : null;
    const decision = await decide({
      sttConf: analysis.sttConf,
      llm: analysis.llm,
      parserAmountPaise: analysis.parserAmountPaise,
      match: { contact: matchedContact || null, score: matchedContact ? 1 : 0, ambiguous: false },
      settings: owner.settings
    });
    const result = resultSchema.parse(await processAnalysis(
      normalizedJob.ownerId,
      { ...normalizedJob, voiceNoteId: voiceNote._id },
      analysis,
      decision
    ));

    await VoiceNote.updateOne({ _id: voiceNote._id }, {
      $set: {
        status: result.status,
        action: result.action ?? null
      }
    });
    return result;
  } catch (error) {
    if (voiceNote) {
      try {
        await VoiceNote.updateOne({ _id: voiceNote._id }, {
          $set: { status: "FAILED", error: error.message }
        });
      } catch (persistError) {
        console.error("Could not persist failed voice note:", persistError);
      }
    }
    console.error("Job processing failed:", error);
    return failedResult;
  }
};
