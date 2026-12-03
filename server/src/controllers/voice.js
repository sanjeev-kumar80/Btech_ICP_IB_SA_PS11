import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { z } from "zod";
import Contact from "../models/Contact.js";
import VoiceNote from "../models/VoiceNote.js";
import { parseCommand } from "../pipeline/llm.js";
import { parseAmount } from "../pipeline/hindiNumbers.js";
import { rankContacts } from "../pipeline/nameMatch.js";
import { decide } from "../pipeline/decide.js";

const audioRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../storage/audio");
const querySchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20), status: z.enum(["RECEIVED", "TRANSCRIBED", "PARSED", "APPLIED", "AWAITING_CONFIRMATION", "FAILED"]).optional() }).passthrough();

export async function listVoiceNotes(req, res) {
  const { page, limit, status } = querySchema.parse(req.query);
  const filter = { ownerId: req.ownerId, ...(status ? { status } : {}) };
  const [items, total] = await Promise.all([
    VoiceNote.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    VoiceNote.countDocuments(filter),
  ]);
  return res.json({ success: true, data: { items, page, limit, total, totalPages: Math.ceil(total / limit) }, message: "Voice log fetched" });
}

function requireValidNoteId(req, res) {
  if (mongoose.isValidObjectId(req.params.id)) return true;
  res.status(400).json({ success: false, error: { code: "INVALID_ID", message: "Invalid voice note id" } });
  return false;
}

export async function getVoiceNote(req, res) {
  if (!requireValidNoteId(req, res)) return undefined;
  const note = await VoiceNote.findOne({ _id: req.params.id, ownerId: req.ownerId }).lean();
  if (!note) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Voice note not found" } });
  return res.json({ success: true, data: note, message: "Voice note fetched" });
}

export async function streamAudio(req, res, next) {
  if (!requireValidNoteId(req, res)) return undefined;
  const note = await VoiceNote.findOne({ _id: req.params.id, ownerId: req.ownerId }).select("audioPath").lean();
  if (!note?.audioPath) return res.status(404).json({ success: false, error: { code: "AUDIO_NOT_FOUND", message: "Audio is not available" } });
  const resolved = path.resolve(note.audioPath);
  const relative = path.relative(audioRoot, resolved);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative) || !fs.existsSync(resolved)) {
    return res.status(404).json({ success: false, error: { code: "AUDIO_NOT_FOUND", message: "Audio file is not available" } });
  }
  res.type(path.extname(resolved) === ".wav" ? "audio/wav" : "audio/ogg");
  const stream = fs.createReadStream(resolved);
  stream.on("error", next);
  return stream.pipe(res);
}

export async function rerunTranscript(req, res) {
  if (!requireValidNoteId(req, res)) return undefined;
  const body = z.object({ transcript: z.string().trim().min(1).max(2000).optional() }).strict().parse(req.body || {});
  const note = await VoiceNote.findOne({ _id: req.params.id, ownerId: req.ownerId });
  if (!note) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Voice note not found" } });
  const transcript = body.transcript || note.transcript;
  if (!transcript) return res.status(400).json({ success: false, error: { code: "TRANSCRIPT_REQUIRED", message: "Provide a transcript to re-run" } });
  const contacts = await Contact.find({ ownerId: req.ownerId, isActive: true }).select("name aliases").lean();
  const known = contacts.flatMap(({ name, aliases }) => [name, ...aliases]);
  const startedAt = Date.now();
  const json = await parseCommand(transcript, known);
  const parserAmountPaise = parseAmount(transcript);
  const candidates = json.json.name ? rankContacts(json.json.name, contacts).slice(0, 3) : [];
  const match = { candidates, best: candidates[0] || null, ambiguous: candidates.length > 1 && candidates[0].score - candidates[1].score <= 0.05 };
  const decision = decide({ sttConf: note.sttConfidence ?? 1, llm: json.json, parserAmountPaise, match, settings: req.owner.settings });
  return res.json({ success: true, data: { transcript, llmJson: json.json, parserAmountPaise, matchCandidates: candidates.map(({ contact, score }) => ({ contactId: contact._id, name: contact.name, score })), decision, latencyMs: { llm: Date.now() - startedAt } }, message: "Dry-run analysis complete; no ledger entry was applied" });
}
