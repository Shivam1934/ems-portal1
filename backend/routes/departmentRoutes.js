import express from "express";
import {
  getDepartments, createDepartment, updateDepartment, deleteDepartment,
} from "../controllers/departmentController.js";
import { protect, allow } from "../middleware/auth.js";

const router = express.Router();
router.use(protect);
router.route("/").get(getDepartments).post(allow("Admin", "HR"), createDepartment);
router.route("/:id")
  .put(allow("Admin", "HR"), updateDepartment)
  .delete(allow("Admin"), deleteDepartment);

export default router;
