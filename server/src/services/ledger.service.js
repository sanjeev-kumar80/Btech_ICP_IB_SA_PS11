import mongoose from "mongoose";
import Contact from "../models/Contact.js";
import Entry from "../models/Entry.js";
import VoiceNote from "../models/VoiceNote.js";
import { invalidateOwnerCache } from "./cache.service.js";

export const DIRECTIONS = Object.freeze({
  CREDIT: 1, ADD_CREDIT: 1,
  PAYMENT_MADE: 1,
  PAYMENT_RECEIVED: -1,
  DEBIT: -1, ADD_DEBIT: -1,
});

export class LedgerError extends Error {
  constructor(message, statusCode = 400, code = "LEDGER_ERROR") {
    super(message);
    this.name = "LedgerError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

function assertAmount(amountPaise) {
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
    throw new LedgerError("amountPaise must be a positive safe integer", 400, "INVALID_AMOUNT");
  }
}

function isTransactionUnsupported(error) {
  const text = `${error?.message || ""} ${error?.codeName || ""}`.toLowerCase();
  return error?.code === 20 || error?.codeName === "IllegalOperation" ||
    text.includes("transaction numbers are only allowed") ||
    text.includes("does not support retryable writes") ||
    text.includes("transactions are not supported");
}

async function runInTransaction(work, fallback) {
  const session = await mongoose.startSession();
  try {
    let value;
    try {
      await session.withTransaction(async () => { value = await work(session); });
      return value;
    } catch (error) {
      if (!isTransactionUnsupported(error)) throw error;
      return await fallback();
    }
  } finally {
    await session.endSession();
  }
}

async function rebuildBalance(contactId, ownerId) {
  const filter = { _id: contactId };
  if (ownerId) filter.ownerId = ownerId;
  const merged = ownerId ? await Contact.find({ ownerId, mergedIntoId: contactId }).select("_id").lean() : [];
  const contactIds = [contactId, ...merged.map((item) => item._id)].map((id) => new mongoose.Types.ObjectId(String(id)));
  const totals = await Entry.aggregate([
    { $match: { contactId: { $in: contactIds }, ...(ownerId ? { ownerId: new mongoose.Types.ObjectId(String(ownerId)) } : {}) } },
    { $group: { _id: null, balancePaise: { $sum: { $multiply: ["$direction", "$amountPaise"] } }, lastEntryAt: { $max: "$date" } } },
  ]);
  const balancePaise = totals[0]?.balancePaise || 0;
  await Contact.updateOne(filter, { $set: { balancePaise, lastEntryAt: totals[0]?.lastEntryAt || null } });
  return balancePaise;
}

async function ensureContact(contactId, ownerId, session) {
  const query = Contact.findOne({ _id: contactId, ownerId });
  const contact = session ? await query.session(session) : await query;
  if (!contact) throw new LedgerError("Contact not found", 404, "CONTACT_NOT_FOUND");
  return contact;
}

async function ensureWritableContact(contactId, ownerId, session) {
  const query = Contact.findOne({ _id: contactId, ownerId, isActive: true, mergedIntoId: null });
  const contact = session ? await query.session(session) : await query;
  if (!contact) throw new LedgerError("Active contact not found", 404, "CONTACT_NOT_FOUND");
  return contact;
}

async function resolveBalanceContactId(contactId, ownerId, session) {
  const query = Contact.findOne({ _id: contactId, ownerId }).select("_id mergedIntoId");
  const contact = session ? await query.session(session) : await query;
  if (!contact) throw new LedgerError("Contact not found", 404, "CONTACT_NOT_FOUND");
  return contact.mergedIntoId || contact._id;
}

async function resolveVoiceNoteId(ownerId, voiceNoteId) {
  if (!voiceNoteId) return null;
  if (mongoose.isValidObjectId(voiceNoteId)) return voiceNoteId;

  const voiceNote = await VoiceNote.findOne({ ownerId, waMessageId: String(voiceNoteId) }).select("_id");
  if (!voiceNote) throw new LedgerError("Voice note not found", 404, "VOICE_NOTE_NOT_FOUND");
  return voiceNote._id;
}

async function addEntry(input) {
  const { ownerId, contactId, type, amountPaise, note = "", source = "manual", by = "owner", voiceNoteId = null } = input;
  if (!ownerId || !contactId) throw new LedgerError("ownerId and contactId are required");
  assertAmount(amountPaise);
  const direction = DIRECTIONS[type];
  if (!direction) throw new LedgerError(`Unsupported entry type: ${type}`);
  if (!mongoose.isValidObjectId(ownerId) || !mongoose.isValidObjectId(contactId)) throw new LedgerError("Invalid ownerId or contactId");
  const resolvedVoiceNoteId = await resolveVoiceNoteId(ownerId, voiceNoteId);
  const normalizedSource = String(source).toLowerCase();

  const create = async (session) => {
    await ensureWritableContact(contactId, ownerId, session);
    const [entry] = await Entry.create([{
      ownerId, contactId, type: type === "ADD_CREDIT" ? "CREDIT" : type === "ADD_DEBIT" ? "DEBIT" : type,
      amountPaise, direction, note, source: normalizedSource, by: String(by), voiceNoteId: resolvedVoiceNoteId,
    }], session ? { session } : {});
    if (session) {
      await Contact.updateOne({ _id: contactId, ownerId }, { $inc: { balancePaise: direction * amountPaise }, $set: { lastEntryAt: entry.date } }, { session });
    }
    return entry;
  };

  const entry = await runInTransaction(create, async () => {
    await ensureWritableContact(contactId, ownerId);
    const entry = await create(null);
    await rebuildBalance(contactId, ownerId);
    return entry;
  });
  await invalidateOwnerCache(ownerId);
  return entry;
}

async function getBalance(contactId, ownerId) {
  if (!mongoose.isValidObjectId(contactId) || !mongoose.isValidObjectId(ownerId)) throw new LedgerError("Invalid contactId or ownerId");
  await ensureContact(contactId, ownerId);
  const merged = await Contact.find({ ownerId, mergedIntoId: contactId }).select("_id").lean();
  const contactIds = [contactId, ...merged.map((item) => item._id)].map((id) => new mongoose.Types.ObjectId(String(id)));
  const totals = await Entry.aggregate([
    { $match: { contactId: { $in: contactIds }, ownerId: new mongoose.Types.ObjectId(String(ownerId)) } },
    { $group: { _id: null, balancePaise: { $sum: { $multiply: ["$direction", "$amountPaise"] } } } },
  ]);
  return totals[0]?.balancePaise || 0;
}

async function undoEntry(entryId, ownerId, metadata = {}) {
  if (!mongoose.isValidObjectId(entryId) || !mongoose.isValidObjectId(ownerId)) throw new LedgerError("Invalid entryId or ownerId");
  const voiceNoteId = await resolveVoiceNoteId(ownerId, metadata.voiceNoteId);
  const doUndo = async (session) => {
    const query = Entry.findOne({ _id: entryId, ownerId });
    const original = session ? await query.session(session) : await query;
    if (!original) throw new LedgerError("Entry not found", 404, "ENTRY_NOT_FOUND");
    if (original.type === "REVERSAL") throw new LedgerError("A reversal cannot be undone", 409, "REVERSAL_CANNOT_BE_UNDONE");
    const existingReversalQuery = Entry.findOne({ reversesEntryId: original._id });
    const existingReversal = session ? await existingReversalQuery.session(session) : await existingReversalQuery;
    const alreadyUndone = Boolean(existingReversal);
    if (alreadyUndone) throw new LedgerError("Entry has already been undone", 409, "ALREADY_UNDONE");
    await ensureContact(original.contactId, ownerId, session);
    const balanceContactId = await resolveBalanceContactId(original.contactId, ownerId, session);
    const [reversal] = await Entry.create([{
      ownerId, contactId: original.contactId, type: "REVERSAL", amountPaise: original.amountPaise,
      direction: -original.direction, note: metadata.note || `Reversal of ${original._id}`,
      source: String(metadata.source || original.source).toLowerCase(), by: String(metadata.by || "owner"),
      voiceNoteId: voiceNoteId || original.voiceNoteId, reversesEntryId: original._id,
    }], session ? { session } : {});
    if (session) await Contact.updateOne({ _id: balanceContactId, ownerId }, { $inc: { balancePaise: -original.direction * original.amountPaise }, $set: { lastEntryAt: reversal.date } }, { session });
    return { entry: reversal, original };
  };

  try {
    const result = await runInTransaction(doUndo, async () => {
      const result = await doUndo(null);
      await rebuildBalance(await resolveBalanceContactId(result.original.contactId, ownerId), ownerId);
      return result;
    });
    const canonicalContactId = await resolveBalanceContactId(result.original.contactId, ownerId);
    const balancePaise = await getBalance(canonicalContactId, ownerId);
    await invalidateOwnerCache(ownerId);
    return { ...result, balancePaise };
  } catch (error) {
    if (error?.code === 11000 || error?.codeName === "DuplicateKey") throw new LedgerError("Entry has already been undone", 409, "ALREADY_UNDONE");
    throw error;
  }
}

async function getTotals(ownerId) {
  if (!mongoose.isValidObjectId(ownerId)) throw new LedgerError("Invalid ownerId");
  const contactTotals = await Entry.aggregate([
    { $match: { ownerId: new mongoose.Types.ObjectId(String(ownerId)) } },
    { $group: { _id: "$contactId", balancePaise: { $sum: { $multiply: ["$direction", "$amountPaise"] } } } },
  ]);
  const contactIds = contactTotals.map((row) => row._id);
  const contacts = await Contact.find({ ownerId, _id: { $in: contactIds } }).select("_id mergedIntoId").lean();
  const rootById = new Map(contacts.map((contact) => [String(contact._id), String(contact.mergedIntoId || contact._id)]));
  const mergedBalances = new Map();
  for (const row of contactTotals) {
    const rootId = rootById.get(String(row._id)) || String(row._id);
    mergedBalances.set(rootId, (mergedBalances.get(rootId) || 0) + row.balancePaise);
  }
  let lenaPaise = 0; let denaPaise = 0; let netPaise = 0;
  for (const balance of mergedBalances.values()) {
    netPaise += balance;
    if (balance > 0) lenaPaise += balance;
    if (balance < 0) denaPaise += Math.abs(balance);
  }
  return { lenaPaise, denaPaise, netPaise };
}

export { addEntry, getBalance, undoEntry, getTotals, rebuildBalance, isTransactionUnsupported };
