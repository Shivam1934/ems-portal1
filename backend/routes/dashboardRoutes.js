import express from "express";
import { getDashboardStats, reviewLeaveFromDashboard } from "../controllers/dashboardController.js";
import { protect, allow } from "../middleware/auth.js";

const router = express.Router();
router.get("/", protect, getDashboardStats);
router.patch("/leaves/:id/review", protect, allow("Admin","HR","Manager"), reviewLeaveFromDashboard);

export default router;
