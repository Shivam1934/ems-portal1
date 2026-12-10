import express from "express";

import {
  fetchEmployees,
  fetchEmployeeById,
  createEmployee,
  editEmployee,
  removeEmployee
} from "../controllers/employeecontroller.js";

const router = express.Router();

router.get("/", fetchEmployees);

router.get("/:id", fetchEmployeeById);

router.post("/", createEmployee);

router.put("/:id", editEmployee);

router.delete("/:id", removeEmployee);

export default router;