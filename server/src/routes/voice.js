import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import VoiceNote from "../models/VoiceNote.js";

const router = Router();
router.use(authOwner);

router.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const status = String(req.query.status || "").trim();
  const filter = { ownerId: req.ownerId };
  if (status) filter.status = status;

  const [items, total] = await Promise.all([
    VoiceNote.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    VoiceNote.countDocuments(filter)
  ]);

  res.json({
    success: true,
    data: { items, page, limit, total, totalPages: Math.ceil(total / limit) },
    message: "Voice notes fetched"
  });
});

router.get("/:id", async (req, res) => {
  const item = await VoiceNote.findOne({ _id: req.params.id, ownerId: req.ownerId }).lean();
  if (!item) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Voice note not found" } });
  res.json({ success: true, data: item, message: "Voice note fetched" });
});

export default router;
