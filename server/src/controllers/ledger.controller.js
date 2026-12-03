import mongoose from "mongoose";
import { z } from "zod";
import Contact from "../models/Contact.js";
import Entry from "../models/Entry.js";
import VoiceNote from "../models/VoiceNote.js";
import PendingAction from "../models/PendingAction.js";
import * as ledger from "../services/ledger.service.js";
import * as apply from "../pipeline/apply.js";

const entryBody = z.object({
  type: z.enum(["CREDIT", "ADD_CREDIT", "PAYMENT_RECEIVED", "DEBIT", "ADD_DEBIT", "PAYMENT_MADE"]),
  amountPaise: z.number().int().positive().safe(),
  note: z.string().trim().max(500).optional().default(""),
}).strict();
const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().max(100).optional(),
  search: z.string().max(200).optional(),
  status: z.enum(["RECEIVED", "TRANSCRIBED", "PARSED", "APPLIED", "AWAITING_CONFIRMATION", "FAILED"]).optional(),
}).passthrough();

function ownerIdOf(req) {
  return req.ownerId || req.user?.ownerId || req.user?._id || req.user?.id;
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function parseListQuery(req, res) {
  const parsed = listQuery.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid pagination or filter", details: parsed.error.issues } });
    return null;
  }
  const { page, limit } = parsed.data;
  return { page, limit, skip: (page - 1) * limit, status: parsed.data.status };
}

function invalidId(id) {
  return !mongoose.isValidObjectId(id);
}

async function listEntries(req, res) {
  const ownerId = ownerIdOf(req);
  const paging = parseListQuery(req, res);
  if (!paging) return undefined;
  if (invalidId(req.params.id)) throw new ledger.LedgerError("Invalid contact id");
  const contact = await Contact.findOne({ _id: req.params.id, ownerId }).select("_id");
  if (!contact) throw new ledger.LedgerError("Contact not found", 404, "CONTACT_NOT_FOUND");
  const mergedContacts = await Contact.find({ ownerId, mergedIntoId: contact._id }).select("_id").lean();
  const contactIds = [contact._id, ...mergedContacts.map((item) => item._id)];
  const { page, limit, skip } = paging;
  const [items, total, balancePaise] = await Promise.all([
    Entry.find({ ownerId, contactId: { $in: contactIds } }).sort({ date: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    Entry.countDocuments({ ownerId, contactId: { $in: contactIds } }),
    ledger.getBalance(contact._id, ownerId),
  ]);
  return res.json({ success: true, data: { items, balancePaise, page, limit, total, totalPages: Math.ceil(total / limit) } });
}

async function addManualEntry(req, res) {
  const ownerId = ownerIdOf(req);
  if (invalidId(req.params.id)) throw new ledger.LedgerError("Invalid contact id");
  const parsed = entryBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid entry", details: parsed.error.issues } });
  const entry = await ledger.addEntry({ ownerId, contactId: req.params.id, ...parsed.data, source: "MANUAL", by: String(ownerId) });
  const balancePaise = await ledger.getBalance(req.params.id, ownerId);
  return res.status(201).json({ success: true, data: { entry, balancePaise }, message: "Ledger entry added" });
}

async function undo(req, res) {
  const ownerId = ownerIdOf(req);
  if (invalidId(req.params.id)) throw new ledger.LedgerError("Invalid entry id");
  const result = await ledger.undoEntry(req.params.id, ownerId, { by: String(ownerId), source: "MANUAL" });
  return res.json({ success: true, data: result, message: "Entry reversed" });
}

async function listVoiceNotes(req, res) {
  const ownerId = ownerIdOf(req);
  const paging = parseListQuery(req, res);
  if (!paging) return undefined;
  const { page, limit, skip, status } = paging;
  const filter = { ownerId };
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    VoiceNote.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    VoiceNote.countDocuments(filter),
  ]);
  return res.json({ success: true, data: { items, page, limit, total, totalPages: Math.ceil(total / limit) } });
}

async function listPending(req, res) {
  const ownerId = ownerIdOf(req);
  const paging = parseListQuery(req, res);
  if (!paging) return undefined;
  const filter = { ownerId, status: "PENDING", expiresAt: { $gt: new Date() } };
  const [items, total] = await Promise.all([
    PendingAction.find(filter).sort({ createdAt: -1, _id: -1 }).skip(paging.skip).limit(paging.limit).lean(),
    PendingAction.countDocuments(filter),
  ]);
  return res.json({ success: true, data: { items, page: paging.page, limit: paging.limit, total, totalPages: Math.ceil(total / paging.limit) } });
}

async function confirmPending(req, res) {
  const ownerId = ownerIdOf(req);
  if (invalidId(req.params.id)) throw new ledger.LedgerError("Invalid pending action id");
  const schema = z.object({
    contactId: z.string().refine(mongoose.isValidObjectId).optional(),
    amountPaise: z.number().int().positive().safe().optional(),
    name: z.string().trim().min(1).max(80).optional(),
    phone: z.string().trim().max(40).optional()
  }).strict();
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid confirmation", details: parsed.error.issues } });
  const result = await apply.confirmPendingAction(ownerId, req.params.id, { ...parsed.data, by: String(ownerId) });
  return res.json({ success: true, data: result, message: result.reply || "Pending action confirmed" });
}

async function cancelPending(req, res) {
  const ownerId = ownerIdOf(req);
  if (invalidId(req.params.id)) throw new ledger.LedgerError("Invalid pending action id");
  const pending = await apply.cancelPendingAction(ownerId, req.params.id);
  return res.json({ success: true, data: { pending }, message: "Pending action cancelled" });
}

export { asyncRoute, listEntries, addManualEntry, undo, listVoiceNotes, listPending, confirmPending, cancelPending };
