import mongoose from "mongoose";
import { z } from "zod";
import Feedback from "../models/Feedback.js";
import Owner from "../models/Owner.js";

const submitSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254).toLowerCase(),
  category: z.enum(["suggestion", "issue", "question", "other"]).default("suggestion"),
  message: z.string().trim().min(10).max(3000),
  website: z.string().max(200).optional().default(""),
}).strict();

const listSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["NEW", "READ", "RESOLVED"]).optional(),
}).strict();

export async function submitFeedback(req, res) {
  const input = submitSchema.parse(req.body || {});
  if (input.website) return res.status(202).json({ success: true, data: { accepted: true }, message: "Thanks for your feedback" });
  const owner = await Owner.findOne({ instanceKey: "primary" }).select("_id").lean();
  const feedback = await Feedback.create({ ownerId: owner?._id || null, name: input.name, email: input.email, category: input.category, message: input.message });
  return res.status(201).json({ success: true, data: { id: feedback._id }, message: "Thanks — your message has been received" });
}

export async function listFeedback(req, res) {
  const { page, limit, status } = listSchema.parse(req.query);
  const filter = { ownerId: { $in: [req.ownerId, null] }, ...(status ? { status } : {}) };
  const [items, total] = await Promise.all([
    Feedback.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Feedback.countDocuments(filter),
  ]);
  return res.json({ success: true, data: { items, page, limit, total, totalPages: Math.ceil(total / limit) }, message: "Feedback inbox fetched" });
}

export async function updateFeedbackStatus(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { code: "INVALID_ID", message: "Invalid feedback id" } });
  const input = z.object({ status: z.enum(["NEW", "READ", "RESOLVED"]) }).strict().parse(req.body || {});
  const item = await Feedback.findOneAndUpdate(
    { _id: req.params.id, ownerId: { $in: [req.ownerId, null] } },
    { $set: { status: input.status } },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!item) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Feedback was not found" } });
  return res.json({ success: true, data: item, message: "Feedback status updated" });
}
