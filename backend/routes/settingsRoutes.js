import express from "express";
import {
  getSettings, updateSettings,
  getHolidays, createHoliday, deleteHoliday,
  getUsers, createUser, updateUser,
} from "../controllers/settingsController.js";
import { protect, allow } from "../middleware/auth.js";

const router = express.Router();
router.use(protect);

router.route("/").get(getSettings).put(allow("Admin"), updateSettings);
router.route("/holidays").get(getHolidays).post(allow("Admin", "HR"), createHoliday);
router.delete("/holidays/:id", allow("Admin", "HR"), deleteHoliday);
router.route("/users").get(allow("Admin"), getUsers).post(allow("Admin"), createUser);
router.put("/users/:id", allow("Admin"), updateUser);

export default router;
