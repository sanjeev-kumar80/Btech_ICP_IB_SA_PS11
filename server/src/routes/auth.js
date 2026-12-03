import { Router } from "express";
import { setup, login, getProfile, updateProfile, changePassword } from "../controllers/auth.js";
import { authOwner } from "../middleware/authOwner.js";

const router = Router();
router.post("/setup", setup);
router.post("/login", login);
router.use(authOwner);
router.get("/me", getProfile);
router.patch("/me", updateProfile);
router.patch("/me/password", changePassword);

export default router;
