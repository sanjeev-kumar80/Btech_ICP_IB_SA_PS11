const mongoose = require("mongoose");

const contactSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  name: { type: String, required: true, trim: true },
  aliases: { type: [String], default: [] },
  normalizedName: { type: String, required: true, trim: true },
  phone: { type: String, default: null, trim: true },
  balancePaise: { type: Number, default: 0 },
  lastEntryAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

contactSchema.index({ ownerId: 1, normalizedName: 1 }, { unique: true });

module.exports = mongoose.models.Contact || mongoose.model("Contact", contactSchema);
