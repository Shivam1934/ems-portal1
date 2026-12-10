import express from "express";
import {
  getAttendance, checkIn, checkOut, manualAttendance, monthlyReport,
} from "../controllers/attendanceController.js";
import { protect, allow } from "../middleware/auth.js";

const router = express.Router();
router.use(protect);

router.get("/", getAttendance);
router.post("/checkin", checkIn);
router.post("/checkout", checkOut);
router.put("/manual", allow("Admin", "HR"), manualAttendance);
router.get("/monthly", monthlyReport);

export default router;
