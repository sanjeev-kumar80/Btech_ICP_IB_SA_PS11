import mongoose from "mongoose";

const contactSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "Owner", required: true, index: true },
  name: { type: String, required: true, trim: true },
  aliases: { type: [String], default: [] },
  phone: { type: String, default: "" },
  normalizedPhone: { type: String, default: "" },
  isActive: { type: Boolean, default: true, index: true },
  normalizedName: { type: String, required: true, index: true },
  balancePaise: { type: Number, default: 0 },
  mergedIntoId: { type: mongoose.Schema.Types.ObjectId, ref: "Contact", default: null, index: true },
  lastReminderAt: { type: Date, default: null },
  reminderLockToken: { type: String, default: null },
  lastEntryAt: { type: Date, default: null }
}, { timestamps: true });

contactSchema.index({ ownerId: 1, normalizedName: 1 });
contactSchema.index({ ownerId: 1, isActive: 1, name: 1, _id: 1 });
contactSchema.index({ ownerId: 1, isActive: 1, normalizedName: 1, name: 1, _id: 1 });
contactSchema.index({ ownerId: 1, isActive: 1, normalizedPhone: 1, _id: 1 });
contactSchema.index({ ownerId: 1, isActive: 1, aliases: 1 });

contactSchema.pre("validate", function normalizePhone() {
  this.normalizedPhone = String(this.phone || "").replace(/\D/g, "");
});

contactSchema.pre("findOneAndUpdate", function normalizeUpdatedPhone() {
  const update = this.getUpdate() || {};
  const phone = update.$set?.phone ?? update.phone;
  if (phone === undefined) return;
  update.$set ||= {};
  update.$set.normalizedPhone = String(phone || "").replace(/\D/g, "");
  this.setUpdate(update);
});

export default mongoose.model("Contact", contactSchema);
