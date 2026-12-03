import { Router } from "express";
import { z } from "zod";
import { authOwner } from "../middleware/authOwner.js";

const router = Router();
router.use(authOwner);

const settingsSchema = z.object({
  confThreshold: z.number().min(0).max(1),
  bigAmountPaise: z.number().int().min(0)
});

router.get("/", async (req, res) => {
  res.json({
    success: true,
    data: req.owner.settings || { confThreshold: 0.75, bigAmountPaise: 500000 },
    message: "Settings fetched"
  });
});

router.patch("/", async (req, res) => {
  const input = settingsSchema.parse(req.body);
  req.owner.settings = input;
  await req.owner.save();
  res.json({ success: true, data: req.owner.settings, message: "Settings updated" });
});

export default router;
