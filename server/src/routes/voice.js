import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { getVoiceNote, listVoiceNotes, rerunTranscript, streamAudio } from "../controllers/voice.js";

const router = Router();
router.use(authOwner);
router.get("/", listVoiceNotes);
router.get("/:id/audio", streamAudio);
router.post("/:id/rerun", rerunTranscript);
router.get("/:id", getVoiceNote);

export default router;
