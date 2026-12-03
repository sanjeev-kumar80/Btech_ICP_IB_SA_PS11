import Contact from "../models/Contact.js";
import { addEntry } from "../services/ledger.service.js";

export const processAnalysis = async (ownerId, job, analysis) => {
  const llm = analysis.llm || {};
  if (llm.intent === "UNKNOWN" || !llm.name) {
    return { status: "AWAITING_CONFIRMATION", replyText: "Yeh command samajh nahi aaya. Thoda aur saaf bolein.", action: null };
  }
  let contact = await Contact.findOne({
    ownerId,
    $or: [{ name: new RegExp(`^${llm.name}$`, "i") }, { aliases: new RegExp(`^${llm.name}$`, "i") }]
  });
  if (!contact) {
    contact = await Contact.create({
      ownerId,
      name: llm.name,
      aliases: [],
      normalizedName: llm.name.toLowerCase(),
      balancePaise: 0
    });
  }
  if (!llm.amountRupees) {
    return { status: "AWAITING_CONFIRMATION", replyText: "Kitne rupaye?", action: null };
  }
  const amountPaise = Number.isInteger(analysis.parserAmountPaise)
    ? analysis.parserAmountPaise
    : llm.amountRupees * 100;
  await addEntry({
    ownerId,
    contactId: contact._id,
    type: llm.intent,
    amountPaise,
    note: llm.note || "",
    source: job.kind === "VOICE" ? "voice" : "text"
  });
  const updated = await Contact.findById(contact._id);
  return {
    status: "APPLIED",
    replyText: `${updated.name}: ₹${(amountPaise / 100).toFixed(2)}, new balance ₹${(updated.balancePaise / 100).toFixed(2)}`,
    action: { intent: llm.intent, contactId: updated._id, amountPaise }
  };
};
