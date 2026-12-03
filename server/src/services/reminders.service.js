import crypto from "node:crypto";
import mongoose from "mongoose";
import Contact from "../models/Contact.js";
import Owner from "../models/Owner.js";
import Reminder from "../models/Reminder.js";
import * as ledger from "./ledger.service.js";
import { getStatus, sendTextMessage } from "../bot/wa.client.js";

function reminderError(message, statusCode = 400, code = "REMINDER_ERROR") {
  return Object.assign(new Error(message), { statusCode, code });
}

function money(paise) {
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function makeMessage(contactName, balancePaise, language = "hinglish") {
  if (language === "english") return `Hello ${contactName}, a friendly reminder that ${money(balancePaise)} is still due on your account. Please contact us if you have already paid. Thank you.`;
  if (language === "hindi") return `Namaste ${contactName}, aapke khaate mein ${money(balancePaise)} baaki hai. Agar aapne payment kar diya hai to kripya is sandesh ko nazarandaz karein. Dhanyavaad.`;
  return `Namaste ${contactName}, aapke khaate mein ${money(balancePaise)} baaki hai. Payment ho chuka ho to is message ko ignore karein. Dhanyavaad.`;
}

export async function previewReminder(ownerId, contactId, now = new Date()) {
  if (!mongoose.isValidObjectId(contactId)) throw reminderError("Invalid contact id", 400, "INVALID_ID");
  const contact = await Contact.findOne({ _id: contactId, ownerId, isActive: true, mergedIntoId: null }).select("name phone lastReminderAt").lean();
  if (!contact) throw reminderError("Contact not found", 404, "CONTACT_NOT_FOUND");
  if (!contact.phone?.trim()) throw reminderError("Add a phone number before sending a reminder", 400, "PHONE_REQUIRED");
  const balancePaise = await ledger.getBalance(contact._id, ownerId);
  if (balancePaise <= 0) throw reminderError("This contact has no outstanding Lena balance", 400, "NO_OUTSTANDING_BALANCE");
  const lastReminderAt = contact.lastReminderAt ? new Date(contact.lastReminderAt) : null;
  const nextAvailableAt = lastReminderAt ? new Date(lastReminderAt.getTime() + 24 * 60 * 60 * 1000) : null;
  const canSend = !nextAvailableAt || now >= nextAvailableAt;
  const owner = await Owner.findById(ownerId).select("settings.replyLanguage").lean();
  return {
    contact: { id: contact._id, name: contact.name, phone: contact.phone },
    balancePaise,
    message: makeMessage(contact.name, balancePaise, owner?.settings?.replyLanguage),
    canSend,
    lastReminderAt,
    nextAvailableAt,
  };
}

export async function sendReminder(ownerId, contactId) {
  const preview = await previewReminder(ownerId, contactId);
  if (!preview.canSend) throw reminderError(`A reminder can be sent again after ${preview.nextAvailableAt.toISOString()}`, 429, "REMINDER_COOLDOWN");
  if (getStatus().state !== "CONNECTED") throw reminderError("Connect WhatsApp before sending a reminder", 503, "WHATSAPP_NOT_CONNECTED");

  const now = new Date();
  const lockToken = crypto.randomUUID();
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const previous = await Contact.findOneAndUpdate(
    { _id: contactId, ownerId, isActive: true, mergedIntoId: null, $or: [{ lastReminderAt: null }, { lastReminderAt: { $lte: cutoff } }] },
    { $set: { lastReminderAt: now, reminderLockToken: lockToken } },
    { returnDocument: "before" },
  );
  if (!previous) throw reminderError("A reminder was sent in the last 24 hours", 429, "REMINDER_COOLDOWN");

  let reminder;
  try {
    reminder = await Reminder.create({ ownerId, contactId, phone: preview.contact.phone, message: preview.message, balancePaise: preview.balancePaise, status: "SENDING" });
    await sendTextMessage(preview.contact.phone, preview.message);
    reminder.status = "SENT";
    reminder.sentAt = new Date();
    await reminder.save();
    await Contact.updateOne({ _id: contactId, ownerId, reminderLockToken: lockToken }, { $unset: { reminderLockToken: 1 } });
    return reminder;
  } catch (error) {
    if (reminder) {
      reminder.status = "FAILED";
      reminder.error = String(error.message || "WhatsApp send failed").slice(0, 500);
      await reminder.save().catch(() => {});
    }
    const restore = previous.lastReminderAt ? { $set: { lastReminderAt: previous.lastReminderAt }, $unset: { reminderLockToken: 1 } } : { $unset: { lastReminderAt: 1, reminderLockToken: 1 } };
    await Contact.updateOne({ _id: contactId, ownerId, reminderLockToken: lockToken }, restore).catch(() => {});
    throw error;
  }
}

export async function listReminders(ownerId, { page = 1, limit = 20 } = {}) {
  const filter = { ownerId };
  const [items, total] = await Promise.all([
    Reminder.find(filter).populate("contactId", "name").sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Reminder.countDocuments(filter),
  ]);
  return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}
