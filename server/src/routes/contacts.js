import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { listContacts, createContact } from "../controllers/contacts.js";

const router = Router();
router.use(authOwner);
router.get("/", listContacts);
router.post("/", createContact);

export default router;
