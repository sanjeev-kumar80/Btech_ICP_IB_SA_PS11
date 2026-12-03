import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { asyncRoute, listPending, confirmPending, cancelPending } from "../controllers/ledger.controller.js";

const router = Router();
router.use(authOwner);
router.get("/", asyncRoute(listPending));
router.post("/:id/confirm", asyncRoute(confirmPending));
router.post("/:id/cancel", asyncRoute(cancelPending));

export default router;
