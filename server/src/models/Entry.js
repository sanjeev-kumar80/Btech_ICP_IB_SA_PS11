const mongoose = require("mongoose");

const entrySchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  contactId: { type: mongoose.Schema.Types.ObjectId, ref: "Contact", required: true, index: true },
  type: { type: String, enum: ["CREDIT", "PAYMENT_RECEIVED", "DEBIT", "PAYMENT_MADE", "REVERSAL"], required: true },
  amountPaise: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  direction: { type: Number, enum: [-1, 1], required: true },
  note: { type: String, default: "", trim: true, maxlength: 500 },
  source: { type: String, enum: ["VOICE", "TEXT", "MANUAL"], default: "MANUAL" },
  by: { type: String, default: "owner" },
  voiceNoteId: { type: String, default: null },
  reversesEntryId: { type: mongoose.Schema.Types.ObjectId, ref: "Entry", default: undefined },
  date: { type: Date, default: Date.now },
}, { timestamps: true });

entrySchema.index({ reversesEntryId: 1 }, { unique: true, partialFilterExpression: { reversesEntryId: { $type: "objectId" } } });
entrySchema.index({ ownerId: 1, contactId: 1, date: -1 });

module.exports = mongoose.models.Entry || mongoose.model("Entry", entrySchema);
