import mongoose from "mongoose";
import { z } from "zod";
import Contact from "./models/Contact.js";
import Owner from "./models/Owner.js";
import PendingAction from "./models/PendingAction.js";
import VoiceNote from "./models/VoiceNote.js";
import { analyze } from "./pipeline/index.js";
import { handlePendingReply, processAnalysis } from "./pipeline/apply.js";

const intents = [
  "ADD_CREDIT",
  "PAYMENT_RECEIVED",
  "ADD_DEBIT",
  "PAYMENT_MADE",
  "QUERY_BALANCE",
  "LIST_DUES",
  "ADD_CONTACT",
  "UPDATE_CONTACT",
  "UNDO_LAST",
  "SEND_REMINDER",
  "UNKNOWN"
];

const jobSchema = z.object({
  ownerId: z.string().refine(mongoose.isValidObjectId, "A valid ownerId is required"),
  waMessageId: z.string().trim().min(1).max(200),
  from: z.string().trim().min(1).max(100),
  kind: z.enum(["TEXT", "VOICE"]),
  text: z.string().optional(),
  audioPath: z.string().optional(),
  requiresApproval: z.boolean().default(false),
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

    if (["APPLIED", "AWAITING_CONFIRMATION"].includes(voiceNote.status) && voiceNote.action?.reply) {
      return resultSchema.parse({ status: voiceNote.status, replyText: voiceNote.action.reply, action: voiceNote.action });
    }

    const pendingAction = await PendingAction.findOne({
        ownerId: normalizedJob.ownerId,
        status: "PENDING",
        expiresAt: { $gt: new Date() }
      });
    const simplePendingReply = normalizedJob.kind === "TEXT" && (
      /^(haan|ha|yes|theek hai|ok|1|2|nahi|nahin|no|cancel)$/i.test(normalizedJob.text.trim()) ||
      (pendingAction?.proposal?.missing === "amount" && /^(?:₹|rs\.?\s*)?[0-9][0-9,]*(?:\.[0-9]{1,2})?$/i.test(normalizedJob.text.trim())) ||
      (pendingAction?.proposal?.missing === "phone" && /^\+?[0-9 ()-]{7,20}$/.test(normalizedJob.text.trim())) ||
      (pendingAction?.proposal?.missing === "name" && normalizedJob.text.trim().length <= 80)
    );
    if (pendingAction && simplePendingReply) {
      const reply = await handlePendingReply(normalizedJob.ownerId, normalizedJob.text, { job: normalizedJob, by: normalizedJob.from });
      const confirmation = resultSchema.parse({
        status: reply.status === "AWAITING_CONFIRMATION" ? "AWAITING_CONFIRMATION" : "APPLIED",
        replyText: reply.replyText || reply.reply || "Theek hai.",
        action: reply.action || null
      });
      await VoiceNote.updateOne({ _id: voiceNote._id }, { $set: { status: confirmation.status, action: confirmation.action ?? null } });
      return confirmation;
    }
    const contacts = await Contact.find({ ownerId: normalizedJob.ownerId })
      .select("name aliases")
      .lean();
    const analysis = analysisSchema.parse(await analyze(
      normalizedJob,
      contacts.flatMap(({ name, aliases }) => [name, ...aliases]),
      owner.settings
    ));

    if (pendingAction) {
      const pendingReply = await handlePendingReply(normalizedJob.ownerId, analysis.transcript, {
        job: normalizedJob,
        analysis,
        by: normalizedJob.from
      });
      if (pendingReply.status !== "NO_PENDING") {
        const result = resultSchema.parse({
          status: pendingReply.status === "AWAITING_CONFIRMATION" ? "AWAITING_CONFIRMATION" : "APPLIED",
          replyText: pendingReply.replyText || pendingReply.reply || "Theek hai.",
          action: pendingReply.action || null
        });
        await VoiceNote.updateOne({ _id: voiceNote._id }, { $set: { status: result.status, action: result.action ?? null } });
        return result;
      }
    }

    const applied = await processAnalysis(
      normalizedJob.ownerId,
      { ...normalizedJob, voiceNoteId: voiceNote._id },
      { ...analysis, settings: owner.settings }
    );

    const result = resultSchema.parse({
      status: applied.status,
      replyText: applied.reply || "Samajh nahi aaya, dobara bolein",
      action: applied.action || applied.voiceNote?.action || null
    });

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
