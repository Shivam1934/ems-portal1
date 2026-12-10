import express from "express";
import {
  headcountReport,
  attendanceMonthlyReport,
  payrollReport,
  joinersExitsReport,
} from "../controllers/reportsController.js";
import { protect, allow } from "../middleware/auth.js";

const router = express.Router();
router.use(protect, allow("Admin", "HR"));

router.get("/headcount", headcountReport);
router.get("/attendance-monthly", attendanceMonthlyReport);
router.get("/payroll", payrollReport);
router.get("/joiners-exits", joinersExitsReport);

export default router;
