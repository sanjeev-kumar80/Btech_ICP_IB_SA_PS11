import { z } from "zod";
import Contact from "../models/Contact.js";

const contactSchema = z.object({
  name: z.string().trim().min(1).max(80),
  aliases: z.array(z.string().trim().min(1)).optional().default([]),
  phone: z.string().trim().optional().default("")
});

const normalizeName = (value) => value
  .normalize("NFKC")
  .toLowerCase()
  .replace(/[^\p{L}\p{N}\s]/gu, "")
  .replace(/\s+/g, " ")
  .trim();

export const listContacts = async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const search = String(req.query.search || "").trim();
  const filter = { ownerId: req.ownerId };
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: regex }, { aliases: regex }, { phone: regex }];
  }
  const [items, total] = await Promise.all([
    Contact.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Contact.countDocuments(filter)
  ]);
  res.json({
    success: true,
    data: { items, page, limit, total, totalPages: Math.ceil(total / limit) },
    message: "Contacts fetched"
  });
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
  const contact = await Contact.create({
    ownerId: req.ownerId,
    name: input.name,
    aliases: input.aliases,
    phone: input.phone,
    normalizedName
  });
  res.status(201).json({ success: true, data: contact, message: "Contact created" });
};
