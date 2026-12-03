import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { listContacts, getContact, createContact, updateContact, mergeContacts } from "../controllers/contacts.js";

const router = Router();
router.use(authOwner);
router.get("/", listContacts);
router.post("/", createContact);
router.get("/:id", getContact);
router.patch("/:id", updateContact);
router.post("/:id/merge", mergeContacts);

export default router;
