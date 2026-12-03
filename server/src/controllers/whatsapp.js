import { z } from "zod";
import { getStatus, initializeWhatsApp, logout } from "../bot/wa.client.js";

const whitelistSchema = z.object({
  numbers: z.array(z.string().trim().min(8).max(20)).max(50).optional(),
  members: z.array(z.object({
    number: z.string().trim().min(8).max(20),
    requiresApproval: z.boolean().optional().default(false),
  }).strict()).max(50).optional(),
}).strict().refine((input) => input.numbers !== undefined || input.members !== undefined, "Provide staff numbers");

export function status(req, res) {
  return res.json({ success: true, data: getStatus(), message: "WhatsApp status" });
}

export async function connect(req, res) {
  await initializeWhatsApp();
  return res.status(202).json({ success: true, data: getStatus(), message: "WhatsApp connection starting" });
}

export async function disconnect(req, res) {
  await logout();
  return res.json({ success: true, data: getStatus(), message: "WhatsApp disconnected" });
}

export async function updateWhitelist(req, res) {
  const input = whitelistSchema.parse(req.body);
  const members = input.members || (input.numbers || []).map((number) => ({ number, requiresApproval: false }));
  const unique = [...new Map(members.map(({ number, requiresApproval }) => [number.replace(/\D/g, ""), { number: number.replace(/\D/g, ""), requiresApproval }]).filter(([number]) => number)).values()];
  const ownerNumber = req.owner.waNumber.replace(/\D/g, "");
  const staff = unique.filter(({ number }) => number !== ownerNumber).map(({ number, requiresApproval }) => ({ number, role: "staff", requiresApproval }));
  req.owner.whitelist = [
    ...(ownerNumber ? [{ number: ownerNumber, role: "owner", requiresApproval: false }] : []),
    ...staff,
  ];
  await req.owner.save();
  return res.json({ success: true, data: { whitelist: req.owner.whitelist }, message: "WhatsApp allow-list updated" });
}
