import mongoose from "mongoose";

const voiceNoteSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "Owner", required: true, index: true },
  waMessageId: { type: String, required: true },
  from: { type: String, required: true },
  kind: { type: String, enum: ["TEXT", "VOICE"], required: true },
  transcript: { type: String, default: "" },
  sttConfidence: { type: Number, default: null },
  llmJson: { type: mongoose.Schema.Types.Mixed, default: null },
  parserAmountPaise: { type: Number, default: null },
  confidence: { type: Number, default: null },
  status: { type: String, enum: ["RECEIVED", "TRANSCRIBED", "PARSED", "APPLIED", "AWAITING_CONFIRMATION", "FAILED", "CANCELLED"], default: "RECEIVED" },
  action: { type: mongoose.Schema.Types.Mixed, default: null },
  latencyMs: { type: mongoose.Schema.Types.Mixed, default: { stt: 0, llm: 0 } },
  error: { type: String, default: "" }
}, { timestamps: true });

voiceNoteSchema.index({ ownerId: 1, waMessageId: 1 }, { unique: true });

export default mongoose.model("VoiceNote", voiceNoteSchema);
