import { z } from "zod";
import Entry from "../models/Entry.js";
import Contact from "../models/Contact.js";
import { addEntry, undoEntry, getBalance } from "../services/ledger.service.js";

const entrySchema = z.object({
  type: z.enum(["ADD_CREDIT", "PAYMENT_RECEIVED", "ADD_DEBIT", "PAYMENT_MADE"]),
  amountPaise: z.number().int().positive(),
  note: z.string().max(500).optional().default(""),
  date: z.string().datetime().optional()
});
const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

export const listEntries = async (req, res) => {
  const contact = await Contact.findOne({ _id: req.params.id, ownerId: req.ownerId }).lean();
  if (!contact) return res.status(404).json({
    success: false,
    error: { code: "NOT_FOUND", message: "Contact not found" }
  });
  const { page, limit } = paginationSchema.parse(req.query);
  const filter = { ownerId: req.ownerId, contactId: contact._id };
  const [items, total] = await Promise.all([
    Entry.find(filter).sort({ date: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Entry.countDocuments(filter)
  ]);
  res.json({
    success: true,
    data: {
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      balancePaise: await getBalance(contact._id, req.ownerId)
    },
    message: "Khata fetched"
  });
};

export const createEntry = async (req, res) => {
  const input = entrySchema.parse(req.body);
  const entry = await addEntry({
    ownerId: req.ownerId,
    contactId: req.params.id,
    type: input.type,
    amountPaise: input.amountPaise,
    note: input.note,
    source: "manual",
    by: "owner"
  });
  res.status(201).json({ success: true, data: entry, message: "Entry added" });
};

export const undoEntryRoute = async (req, res) => {
  const reversal = await undoEntry(req.params.id, req.ownerId);
  res.status(201).json({ success: true, data: reversal, message: "Entry reversed" });
};
