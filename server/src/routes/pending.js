import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { listPending } from "../controllers/pending.js";

const router = Router();
router.use(authOwner);
router.get("/", listPending);
router.post("/:id/confirm", (req, res) => res.status(501).json({
  success: false,
  error: { code: "NOT_IMPLEMENTED", message: "Pending confirmation is handled after M5 integration" }
}));
router.post("/:id/cancel", async (req, res) => {
  await (await import("../models/PendingAction.js")).default.findOneAndUpdate(
    { _id: req.params.id, ownerId: req.ownerId },
    { status: "CANCELLED" }
  );
  res.json({ success: true, data: null, message: "Pending action cancelled" });
});

export default router;
