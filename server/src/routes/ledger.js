import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { listEntries, createEntry, undoEntryRoute } from "../controllers/ledger.js";

const router = Router();
router.use(authOwner);
router.get("/contacts/:id/entries", listEntries);
router.post("/contacts/:id/entries", createEntry);
router.post("/entries/:id/undo", undoEntryRoute);

export default router;
