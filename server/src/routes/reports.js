import { Router } from "express";
import { authOwner } from "../middleware/authOwner.js";
import { exportCsv, getReports } from "../controllers/reports.js";

const router = Router();
router.use(authOwner);
router.get("/", getReports);
router.get("/aging", getReports);
router.get("/monthly", getReports);
router.get("/export.csv", exportCsv);

export default router;
