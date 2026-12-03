import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";

const router = Router();
router.use(authOwner);

router.get("/status", async (req, res) => {
  res.json({
    success: true,
    data: {
      state: "DISCONNECTED",
      qr: null,
      linkedNumber: req.owner.waNumber || "",
      updatedAt: new Date().toISOString()
    },
    message: "WhatsApp status fetched"
  });
});

export default router;
