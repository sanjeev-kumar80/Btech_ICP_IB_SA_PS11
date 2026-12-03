const express = require("express");
const requireOwner = require("../middleware/requireOwner");
const controller = require("../controllers/ledger.controller");

const router = express.Router();
router.use(requireOwner);
router.route("/contacts/:id/entries")
  .get(controller.asyncRoute(controller.listEntries))
  .post(controller.asyncRoute(controller.addManualEntry));
router.post("/entries/:id/undo", controller.asyncRoute(controller.undo));
router.get("/voice-notes", controller.asyncRoute(controller.listVoiceNotes));
router.get("/pending", controller.asyncRoute(controller.listPending));
router.post("/pending/:id/confirm", controller.asyncRoute(controller.confirmPending));
router.post("/pending/:id/cancel", controller.asyncRoute(controller.cancelPending));

module.exports = router;
