import express from "express";
import {
  getLeaves, applyLeave, reviewLeave, getLeaveBalance,
} from "../controllers/leaveController.js";
import { protect, allow } from "../middleware/auth.js";

const router = express.Router();
router.use(protect);

router.get("/", getLeaves);
router.post("/", applyLeave);
router.patch("/:id/review", allow("Admin", "HR", "Manager"), reviewLeave);
router.get("/balance/:employeeId", getLeaveBalance);

export default router;
