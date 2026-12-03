import { z } from "zod";
import { getStatus, initializeWhatsApp, logout } from "../bot/wa.client.js";

const whitelistSchema = z.object({
  numbers: z.array(z.string().trim().min(8).max(20)).max(50),
}).strict();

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
  const { numbers } = whitelistSchema.parse(req.body);
  const unique = [...new Set(numbers.map((number) => number.replace(/\D/g, "")).filter(Boolean))];
  const ownerNumber = req.owner.waNumber.replace(/\D/g, "");
  const staff = unique.filter((number) => number !== ownerNumber).map((number) => ({ number, role: "staff", requiresApproval: false }));
  req.owner.whitelist = [
    ...(ownerNumber ? [{ number: ownerNumber, role: "owner", requiresApproval: false }] : []),
    ...staff,
  ];
  await req.owner.save();
  return res.json({ success: true, data: { whitelist: req.owner.whitelist }, message: "WhatsApp allow-list updated" });
}
