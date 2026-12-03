import mongoose from "mongoose";

const reminderSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "Owner", required: true, index: true },
  contactId: { type: mongoose.Schema.Types.ObjectId, ref: "Contact", required: true, index: true },
  phone: { type: String, required: true },
  message: { type: String, required: true, maxlength: 1000 },
  balancePaise: { type: Number, required: true },
  status: { type: String, enum: ["SENDING", "SENT", "FAILED"], default: "SENDING", index: true },
  sentAt: { type: Date, default: null },
  error: { type: String, default: null },
}, { timestamps: true });

reminderSchema.index({ ownerId: 1, contactId: 1, createdAt: -1 });
reminderSchema.index({ ownerId: 1, createdAt: -1, _id: -1 });

export default mongoose.models.Reminder || mongoose.model("Reminder", reminderSchema);
