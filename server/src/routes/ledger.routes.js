import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import * as controller from "../controllers/ledger.controller.js";

const router = Router();
router.use(authOwner);
router.route("/contacts/:id/entries")
  .get(controller.asyncRoute(controller.listEntries))
  .post(controller.asyncRoute(controller.addManualEntry));
router.post("/entries/:id/undo", controller.asyncRoute(controller.undo));
router.get("/voice-notes", controller.asyncRoute(controller.listVoiceNotes));
router.get("/pending", controller.asyncRoute(controller.listPending));
router.post("/pending/:id/confirm", controller.asyncRoute(controller.confirmPending));
router.post("/pending/:id/cancel", controller.asyncRoute(controller.cancelPending));

export default router;
