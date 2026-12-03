import mongoose from "mongoose";

const incomingJobSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "Owner", required: true, index: true },
  waMessageId: { type: String, required: true },
  payload: { type: mongoose.Schema.Types.Mixed, required: true },
  status: { type: String, enum: ["QUEUED", "PROCESSING", "RETRY", "COMPLETED"], default: "QUEUED", index: true },
  attempts: { type: Number, default: 0 },
  nextAttemptAt: { type: Date, default: Date.now, index: true },
  failureNotified: { type: Boolean, default: false },
  replyText: { type: String, default: "" },
  processingComplete: { type: Boolean, default: false },
  resultStatus: { type: String, enum: ["APPLIED", "AWAITING_CONFIRMATION", "FAILED", null], default: null },
  lastError: { type: String, default: null },
}, { timestamps: true });

incomingJobSchema.index({ ownerId: 1, waMessageId: 1 }, { unique: true });
incomingJobSchema.index({ status: 1, nextAttemptAt: 1, createdAt: 1 });

export default mongoose.models.IncomingJob || mongoose.model("IncomingJob", incomingJobSchema);
