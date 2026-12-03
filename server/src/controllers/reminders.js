import mongoose from "mongoose";
import { z } from "zod";
import { listReminders, previewReminder, sendReminder } from "../services/reminders.service.js";

const contactBody = z.object({ contactId: z.string().refine(mongoose.isValidObjectId) }).strict();

export async function preview(req, res) {
  const input = contactBody.parse(req.body);
  const data = await previewReminder(req.ownerId, input.contactId);
  return res.json({ success: true, data, message: "Reminder preview ready" });
}

export async function send(req, res) {
  const input = contactBody.parse(req.body);
  const data = await sendReminder(req.ownerId, input.contactId);
  return res.status(201).json({ success: true, data, message: "Reminder sent" });
}

export async function history(req, res) {
  const query = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) }).strict().parse(req.query);
  return res.json({ success: true, data: await listReminders(req.ownerId, query), message: "Reminder history fetched" });
}
