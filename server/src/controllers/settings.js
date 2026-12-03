import { z } from "zod";

const settingsSchema = z.object({
  confThreshold: z.number().min(0).max(1).optional(),
  bigAmountPaise: z.number().int().positive().safe().optional(),
  replyLanguage: z.enum(["hinglish", "hindi", "english"]).optional(),
  replyStyle: z.enum(["concise", "friendly"]).optional(),
  ollamaModel: z.string().trim().max(100).optional(),
  whisperModel: z.string().trim().max(100).optional(),
  whisperLanguage: z.enum(["auto", "hi", "en"]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one setting is required");

export function getSettings(req, res) {
  return res.json({
    success: true,
    data: { ...req.owner.get("settings"), whitelist: req.owner.whitelist },
    message: "Settings fetched",
  });
}

export async function updateSettings(req, res) {
  const input = settingsSchema.parse(req.body);
  for (const [key, value] of Object.entries(input)) req.owner.set(`settings.${key}`, value);
  await req.owner.save();
  return res.json({
    success: true,
    data: { ...req.owner.get("settings"), whitelist: req.owner.whitelist },
    message: "Settings updated",
  });
}
