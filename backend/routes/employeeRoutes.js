import express from "express";
import {
  getEmployees, getEmployeeById, createEmployee,
  updateEmployee, archiveEmployee, getEmployeeDetail,
} from "../controllers/employeeController.js";
import { protect, allow } from "../middleware/auth.js";

const router = express.Router();
router.use(protect);

router.route("/").get(getEmployees).post(allow("Admin", "HR"), createEmployee);
router.get("/:id/detail", getEmployeeDetail);
router.route("/:id")
  .get(getEmployeeById)
  .put(allow("Admin", "HR"), updateEmployee);
router.patch("/:id/archive", allow("Admin", "HR"), archiveEmployee);

export default router;
