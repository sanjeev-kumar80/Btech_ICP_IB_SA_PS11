import Contact from "../models/Contact.js";
import { addEntry } from "../services/ledger.service.js";

const normalizeName = (name) => name
  .normalize("NFKC")
  .toLowerCase()
  .replace(/[^\p{L}\p{N}\s]/gu, "")
  .replace(/\s+/g, " ")
  .trim();

export const processAnalysis = async (ownerId, job, analysis, decision) => {
  const llm = analysis.llm;
  const amountPaise = analysis.parserAmountPaise
    ?? (Number.isFinite(llm.amountRupees) ? Math.round(llm.amountRupees * 100) : null);

  if (decision.needsConfirm) {
    return {
      status: "AWAITING_CONFIRMATION",
      replyText: amountPaise == null ? "Kitne rupaye?" : "Is entry ko confirm karein.",
      action: { intent: llm.intent, name: llm.name, amountPaise }
    };
  }

  if (!["ADD_CREDIT", "PAYMENT_RECEIVED", "ADD_DEBIT", "PAYMENT_MADE"].includes(llm.intent)) {
    throw Object.assign(new Error(`Unsupported ledger intent: ${llm.intent}`), { code: "UNSUPPORTED_INTENT" });
  }
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw Object.assign(new Error("The proposed amount is invalid"), { code: "INVALID_AMOUNT" });
  }

  const normalizedName = normalizeName(llm.name);
  let contact = await Contact.findOne({
    ownerId,
    $or: [
      { normalizedName },
      { aliases: { $in: [llm.name] } }
    ]
  });
  if (!contact) {
    try {
      contact = await Contact.create({
        ownerId,
        name: llm.name.trim(),
        aliases: [],
        normalizedName,
        balancePaise: 0
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      contact = await Contact.findOne({ ownerId, normalizedName });
      if (!contact) throw error;
    }
  }

  const entry = await addEntry({
    ownerId,
    contactId: contact._id,
    type: llm.intent,
    amountPaise,
    note: llm.note || "",
    source: job.kind === "VOICE" ? "voice" : "text",
    by: "owner",
    voiceNoteId: job.voiceNoteId || null
  });
  const updatedContact = await Contact.findOne({ _id: contact._id, ownerId });
  const balanceRupees = (updatedContact.balancePaise / 100).toFixed(2);
  const amountRupees = (amountPaise / 100).toFixed(2);

  return {
    status: "APPLIED",
    replyText: `${updatedContact.name}: ₹${amountRupees}, new balance ₹${balanceRupees}`,
    action: { entryId: entry._id, contactId: updatedContact._id, intent: llm.intent, amountPaise }
  };
};
