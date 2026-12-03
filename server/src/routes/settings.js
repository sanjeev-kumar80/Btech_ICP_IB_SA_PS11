import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { getSettings, updateSettings } from "../controllers/settings.js";

const router = Router();
router.use(authOwner);
router.get("/", getSettings);
router.patch("/", updateSettings);

export default router;
