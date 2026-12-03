import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { listPending } from "../controllers/pending.js";

const router = Router();
router.use(authOwner);
router.get("/", listPending);
router.post("/:id/confirm", async (req, res) => {
  const pending = await (await import("../models/PendingAction.js")).default.findOne({
    _id: req.params.id,
    ownerId: req.ownerId,
    status: "PENDING"
  });
  if (!pending) return res.status(404).json({
    success: false,
    error: { code: "NOT_FOUND", message: "Pending action not found or already resolved" }
  });

  const action = pending.proposal?.action;
  if (action?.contactId && action?.intent && Number.isInteger(action?.amountPaise) && action.amountPaise > 0) {
    const { addEntry } = await import("../services/ledger.service.js");
    await addEntry({
      ownerId: req.ownerId,
      contactId: action.contactId,
      type: action.intent,
      amountPaise: action.amountPaise,
      note: pending.proposal?.note || "Confirmed from pending action",
      source: "whatsapp",
      by: "owner",
      voiceNoteId: pending.voiceNoteId
    });
  }

  pending.status = "CONFIRMED";
  await pending.save();
  res.json({ success: true, data: pending, message: "Pending action confirmed" });
});
router.post("/:id/cancel", async (req, res) => {
  await (await import("../models/PendingAction.js")).default.findOneAndUpdate(
    { _id: req.params.id, ownerId: req.ownerId },
    { status: "CANCELLED" }
  );
  res.json({ success: true, data: null, message: "Pending action cancelled" });
});

export default router;
