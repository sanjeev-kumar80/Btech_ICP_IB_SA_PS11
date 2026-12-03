import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { history, preview, send } from "../controllers/reminders.js";

const router = Router();
router.use(authOwner);
router.get("/", history);
router.post("/preview", preview);
router.post("/send", send);

export default router;
