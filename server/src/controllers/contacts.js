import { z } from "zod";
import Contact from "../models/Contact.js";
import { cacheAside, invalidateOwnerCache } from "../services/cache.service.js";
import { paginationMeta, paginationSchema } from "../utils/pagination.js";

const contactSchema = z.object({
  name: z.string().trim().min(1).max(80),
  aliases: z.array(z.string().trim().min(1).max(80)).max(20).optional().default([]),
  phone: z.string().trim().max(40).optional().default("")
});
const updateContactSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  aliases: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  phone: z.string().trim().max(40).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one contact field is required");

const listContactsSchema = paginationSchema.extend({
  search: z.string().trim().max(100).default("")
});

const normalizeName = (value) => value
  .normalize("NFKC")
  .toLowerCase()
  .replace(/[^\p{L}\p{N}\s]/gu, "")
  .replace(/\s+/g, " ")
  .trim();

export const listContacts = async (req, res) => {
  const { page, limit, search } = listContactsSchema.parse(req.query);
  const data = await cacheAside({
    ownerId: req.ownerId,
    namespace: "contacts",
    params: { page, limit, search: search.toLocaleLowerCase("en-IN") },
    ttlSeconds: 8,
    load: async () => {
      const filter = { ownerId: req.ownerId, isActive: true };
      if (search) {
        const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const normalizedSearch = search.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
        const escapedNormalizedSearch = normalizedSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const phoneSearch = search.replace(/\D/g, "");
        filter.$or = [
          ...(normalizedSearch ? [{ normalizedName: new RegExp(`^${escapedNormalizedSearch}`) }] : []),
          { aliases: new RegExp(`^${escaped}`, "i") },
          ...(phoneSearch ? [{ normalizedPhone: new RegExp(`^${phoneSearch}`) }, { phone: new RegExp(`^${escaped}`) }] : []),
        ];
      }
      const [items, total] = await Promise.all([
        Contact.find(filter).select("name aliases phone balancePaise lastEntryAt createdAt").sort({ name: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
        Contact.countDocuments(filter),
      ]);
      return { items, ...paginationMeta({ page, limit, total }) };
    },
  });
  res.json({
    success: true,
    data,
    message: "Contacts fetched"
  });
};

export const getContact = async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ success: false, error: { code: "INVALID_ID", message: "Invalid contact id" } });
  const contact = await Contact.findOne({ _id: req.params.id, ownerId: req.ownerId, isActive: true }).lean();
  if (!contact) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Contact not found" } });
  return res.json({ success: true, data: contact, message: "Contact fetched" });
};

export const createContact = async (req, res) => {
  const input = contactSchema.parse(req.body);
  const normalizedName = normalizeName(input.name);
  const existing = await Contact.findOne({ ownerId: req.ownerId, normalizedName });
  if (existing) {
    return res.status(409).json({
      success: false,
      error: { code: "CONTACT_EXISTS", message: "A contact with this name already exists" }
    });
  }
  try {
    const contact = await Contact.create({
      ownerId: req.ownerId,
      name: input.name,
      aliases: input.aliases,
      phone: input.phone,
      normalizedName
    });
    await invalidateOwnerCache(req.ownerId);
    return res.status(201).json({ success: true, data: contact, message: "Contact created" });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return res.status(409).json({
      success: false,
      error: { code: "CONTACT_EXISTS", message: "A contact with this name already exists" }
    });
  }
};

export const updateContact = async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ success: false, error: { code: "INVALID_ID", message: "Invalid contact id" } });
  const input = updateContactSchema.parse(req.body);
  const current = await Contact.findOne({ _id: req.params.id, ownerId: req.ownerId });
  if (!current) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Contact not found" } });
  const update = { ...input };
  if (input.phone !== undefined) update.normalizedPhone = input.phone.replace(/\D/g, "");
  if (input.name) {
    update.normalizedName = normalizeName(input.name);
    const duplicate = await Contact.exists({ ownerId: req.ownerId, normalizedName: update.normalizedName, _id: { $ne: current._id } });
    if (duplicate) return res.status(409).json({ success: false, error: { code: "CONTACT_EXISTS", message: "A contact with this name already exists" } });
  }
  try {
    const contact = await Contact.findOneAndUpdate({ _id: current._id, ownerId: req.ownerId }, { $set: update }, { returnDocument: "after", runValidators: true });
    await invalidateOwnerCache(req.ownerId);
    return res.json({ success: true, data: contact, message: "Contact updated" });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, error: { code: "CONTACT_EXISTS", message: "A contact with this name already exists" } });
    throw error;
  }
};

export const mergeContacts = async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ success: false, error: { code: "INVALID_ID", message: "Invalid primary contact id" } });
  const body = z.object({ duplicateId: z.string().regex(/^[a-f\d]{24}$/i) }).strict().parse(req.body);
  if (body.duplicateId === req.params.id) return res.status(400).json({ success: false, error: { code: "INVALID_MERGE", message: "Choose another contact to merge" } });
  const [primary, duplicate] = await Promise.all([
    Contact.findOne({ _id: req.params.id, ownerId: req.ownerId, isActive: true }),
    Contact.findOne({ _id: body.duplicateId, ownerId: req.ownerId, isActive: true }),
  ]);
  if (!primary || !duplicate) return res.status(404).json({ success: false, error: { code: "CONTACT_NOT_FOUND", message: "Both active contacts must belong to this owner" } });
  const aliasValues = [...primary.aliases, duplicate.name, ...duplicate.aliases];
  primary.aliases = [...new Map(aliasValues.map((alias) => [normalizeName(alias), alias])).values()].filter((alias) => normalizeName(alias) !== primary.normalizedName);
  if (!primary.phone) primary.phone = duplicate.phone;
  duplicate.isActive = false;
  duplicate.mergedIntoId = primary._id;
  await primary.save();
  await duplicate.save();
  const { rebuildBalance } = await import("../services/ledger.service.js");
  const balancePaise = await rebuildBalance(primary._id, req.ownerId);
  await invalidateOwnerCache(req.ownerId);
  return res.json({ success: true, data: { contact: { ...primary.toObject(), balancePaise }, mergedContactId: duplicate._id }, message: "Contacts merged. Existing ledger entries were preserved." });
};
