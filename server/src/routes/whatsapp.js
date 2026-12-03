import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { connect, disconnect, status, updateWhitelist } from "../controllers/whatsapp.js";

const router = Router();
router.use(authOwner);
router.get("/status", status);
router.post("/connect", connect);
router.post("/logout", disconnect);
router.put("/whitelist", updateWhitelist);

export default router;
