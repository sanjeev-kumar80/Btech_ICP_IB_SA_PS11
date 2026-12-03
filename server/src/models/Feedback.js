import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "Owner", default: null, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  category: { type: String, enum: ["suggestion", "issue", "question", "other"], default: "suggestion", index: true },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  status: { type: String, enum: ["NEW", "READ", "RESOLVED"], default: "NEW", index: true },
}, { timestamps: true });

feedbackSchema.index({ ownerId: 1, status: 1, createdAt: -1, _id: -1 });

export default mongoose.models.Feedback || mongoose.model("Feedback", feedbackSchema);
