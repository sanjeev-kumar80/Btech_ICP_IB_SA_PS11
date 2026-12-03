import mongoose from "mongoose";

const pendingActionSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "Owner", required: true, index: true },
  voiceNoteId: { type: mongoose.Schema.Types.ObjectId, ref: "VoiceNote", default: null },
  proposal: { type: mongoose.Schema.Types.Mixed, required: true },
  options: { type: [String], default: [] },
  expiresAt: { type: Date, required: true, expires: 0 },
  status: { type: String, enum: ["PENDING", "CONFIRMED", "CANCELLED", "EXPIRED"], default: "PENDING" }
}, { timestamps: true });

export default mongoose.model("PendingAction", pendingActionSchema);
