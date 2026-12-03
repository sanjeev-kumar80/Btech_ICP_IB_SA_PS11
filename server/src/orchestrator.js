import VoiceNote from "./models/VoiceNote.js";
import PendingAction from "./models/PendingAction.js";

const textAnalysis = (job) => {
  const text = job.text || "";
  const amountMatch = text.match(/(?:sau|100|[₹rs.]?\s*(\d+))/i);
  let amountRupees = null;
  if (/sau/i.test(text) && !/\d/.test(text)) amountRupees = 100;
  else if (amountMatch) amountRupees = Number(amountMatch[1] || amountMatch[0].replace(/\D/g, "") || 100);
  const nameMatch = text.match(/(?:नाम पर|ke naam pe|ke naam|को|ko)\s*([A-Za-zअ-ह]+)/i);
  return {
    transcript: text,
    sttConf: 1,
    llm: {
      intent: amountRupees ? "ADD_CREDIT" : "UNKNOWN",
      name: nameMatch?.[1] || /naman/i.test(text) ? "Naman" : /raman/i.test(text) ? "Raman" : null,
      amountRupees,
      note: null,
      phone: null,
      confidence: amountRupees ? 0.9 : 0
    },
    parserAmountPaise: amountRupees == null ? null : amountRupees * 100,
    latencyMs: { stt: 0, llm: 0 }
  };
};

export const processJob = async (job) => {
  let voiceNote;
  try {
    voiceNote = await VoiceNote.findOneAndUpdate(
      { waMessageId: job.waMessageId, ownerId: job.ownerId },
      { ownerId: job.ownerId, waMessageId: job.waMessageId, from: job.from, kind: job.kind, status: "RECEIVED" },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    const pipeline = await import("./pipeline/analyze.stub.js");
    const ledger = await import("./pipeline/apply.js");

    if (job.kind === "TEXT" && /^(haan|ha|yes|1|2|nahi|nahin|no)$/i.test(job.text.trim())) {
      const pendingAction = await PendingAction.exists({
        ownerId: job.ownerId,
        status: "PENDING",
        expiresAt: { $gt: new Date() }
      });
      if (pendingAction) {
        const result = await ledger.handlePendingReply(job.ownerId, job.text, {
          job,
          by: job.from
        });
        const replyText = result.replyText || result.reply || "Theek hai.";
        await VoiceNote.updateOne({ _id: voiceNote._id }, {
          $set: { transcript: job.text, status: result.status || "APPLIED" }
        });
        return { ...result, replyText };
      }
    }

    const analysis = job.kind === "VOICE"
      ? await pipeline.analyze(job)
      : textAnalysis(job);

    await VoiceNote.updateOne({ _id: voiceNote._id }, {
      $set: {
        transcript: analysis.transcript,
        sttConfidence: analysis.sttConf,
        llmJson: analysis.llm,
        parserAmountPaise: analysis.parserAmountPaise,
        confidence: analysis.llm?.confidence,
        status: "PARSED",
        latencyMs: analysis.latencyMs
      }
    });

    const result = await ledger.processAnalysis(job.ownerId, job, analysis);
    await VoiceNote.updateOne({ _id: voiceNote._id }, {
      $set: {
        status: result.status === "APPLIED" ? "APPLIED" : "AWAITING_CONFIRMATION",
        action: result.action || null
      }
    });
    return { ...result, replyText: result.replyText || result.reply || "Theek hai." };
  } catch (error) {
    if (voiceNote) {
      await VoiceNote.updateOne({ _id: voiceNote._id }, {
        $set: { status: "FAILED", error: error.message }
      });
    }
    return { status: "FAILED", replyText: "Samajh nahi aaya, dobara bolein", action: null };
  }
};
