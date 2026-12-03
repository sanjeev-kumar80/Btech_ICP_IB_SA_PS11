import mongoose from "mongoose";
import Entry from "../models/Entry.js";
import Contact from "../models/Contact.js";

const directions = {
  ADD_CREDIT: 1,
  PAYMENT_MADE: 1,
  PAYMENT_RECEIVED: -1,
  ADD_DEBIT: -1
};

export const rebuildBalance = async (contactId) => {
  const weighted = await Entry.aggregate([
    { $match: { contactId: new mongoose.Types.ObjectId(contactId) } },
    { $group: { _id: null, balancePaise: { $sum: { $multiply: ["$amountPaise", "$direction"] } } } }
  ]);
  const balancePaise = weighted[0]?.balancePaise || 0;
  await Contact.findByIdAndUpdate(contactId, { balancePaise });
  return balancePaise;
};

export const addEntry = async ({ ownerId, contactId, type, amountPaise, note = "", source = "manual", by = "owner", voiceNoteId = null }) => {
  if (!directions[type]) throw Object.assign(new Error("Unknown ledger entry type"), { statusCode: 400, code: "INVALID_ENTRY_TYPE" });
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) throw Object.assign(new Error("amountPaise must be a positive integer"), { statusCode: 400, code: "VALIDATION_ERROR" });

  const contact = await Contact.findOne({ _id: contactId, ownerId });
  if (!contact) throw Object.assign(new Error("Contact not found"), { statusCode: 404, code: "NOT_FOUND" });

  const session = await mongoose.startSession();
  let entry;
  try {
    await session.withTransaction(async () => {
      [entry] = await Entry.create([{
        ownerId, contactId, type, amountPaise, direction: directions[type],
        note, source, by, voiceNoteId
      }], { session });
      await Contact.updateOne(
        { _id: contactId, ownerId },
        { $inc: { balancePaise: directions[type] * amountPaise }, $set: { lastEntryAt: new Date() } },
        { session }
      );
    });
  } catch (error) {
    // MongoDB transaction fallback for standalone/local deployments.
    if (!session.inTransaction()) {
      [entry] = await Entry.create([{
        ownerId, contactId, type, amountPaise, direction: directions[type],
        note, source, by, voiceNoteId
      }]);
      await Contact.updateOne(
        { _id: contactId, ownerId },
        { $inc: { balancePaise: directions[type] * amountPaise }, $set: { lastEntryAt: new Date() } }
      );
    } else throw error;
  } finally {
    await session.endSession();
  }
  return entry;
};

export const undoEntry = async (entryId, ownerId) => {
  const original = await Entry.findOne({ _id: entryId, ownerId });
  if (!original) throw Object.assign(new Error("Entry not found"), { statusCode: 404, code: "NOT_FOUND" });
  if (await Entry.exists({ ownerId, reversesEntryId: original._id })) {
    throw Object.assign(new Error("This entry has already been undone"), { statusCode: 409, code: "ALREADY_UNDONE" });
  }
  const reversal = await Entry.create({
    ownerId,
    contactId: original.contactId,
    type: "REVERSAL",
    amountPaise: original.amountPaise,
    direction: -original.direction,
    note: `Reversal of ${original._id}`,
    date: new Date(),
    source: original.source,
    voiceNoteId: original.voiceNoteId,
    by: "owner",
    reversesEntryId: original._id
  });
  await rebuildBalance(original.contactId);
  return reversal;
};

export const getBalance = async (contactId, ownerId) => {
  const contact = await Contact.findOne({ _id: contactId, ownerId }).lean();
  if (!contact) throw Object.assign(new Error("Contact not found"), { statusCode: 404, code: "NOT_FOUND" });
  return contact.balancePaise;
};
