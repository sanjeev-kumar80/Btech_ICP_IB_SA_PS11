import mongoose from "mongoose";

const whitelistSchema = new mongoose.Schema({
  number: { type: String, required: true },
  role: { type: String, enum: ["owner", "staff"], default: "owner" },
  requiresApproval: { type: Boolean, default: false }
}, { _id: false });

const ownerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  businessName: { type: String, trim: true, maxlength: 100, default: "" },
  businessType: { type: String, trim: true, maxlength: 60, default: "" },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  instanceKey: { type: String, default: "primary", unique: true, select: false },
  passwordHash: { type: String, required: true },
  authVersion: { type: Number, default: 0, min: 0 },
  waNumber: { type: String, default: "" },
  whitelist: { type: [whitelistSchema], default: [] },
  settings: {
    confThreshold: { type: Number, min: 0, max: 1, default: 0.75 },
    bigAmountPaise: { type: Number, min: 0, default: 500000 },
    replyLanguage: { type: String, enum: ["hinglish", "hindi", "english"], default: "hinglish" },
    replyStyle: { type: String, enum: ["concise", "friendly"], default: "concise" },
    ollamaModel: { type: String, trim: true, default: "" },
    whisperModel: { type: String, trim: true, default: "" },
    whisperLanguage: { type: String, enum: ["auto", "hi", "en"], default: "auto" }
  }
}, { timestamps: true });

export default mongoose.model("Owner", ownerSchema);
