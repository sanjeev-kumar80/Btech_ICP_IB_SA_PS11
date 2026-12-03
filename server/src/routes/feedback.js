import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { feedbackRateLimit } from "../middleware/feedbackRateLimit.js";
import { listFeedback, submitFeedback, updateFeedbackStatus } from "../controllers/feedback.js";

const router = Router();
router.post("/", feedbackRateLimit, submitFeedback);
router.use(authOwner);
router.get("/", listFeedback);
router.patch("/:id", updateFeedbackStatus);

export default router;
