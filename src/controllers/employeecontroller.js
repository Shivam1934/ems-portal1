import {
  getEmployees,
  getEmployeeById,
  addEmployee,
  updateEmployee,
  deleteEmployee
} from "../data/employees.js";

// GET all employees
export const fetchEmployees = (req, res) => {
  res.status(200).json({
    success: true,
    count: getEmployees().length,
    data: getEmployees()
  });
};

// GET employee by ID
export const fetchEmployeeById = (req, res) => {
  const employee = getEmployeeById(req.params.id);

  if (!employee) {
    return res.status(404).json({
      success: false,
      message: "Employee not found"
    });
  }

  res.status(200).json({
    success: true,
    data: employee
  });
};

// POST create employee
export const createEmployee = (req, res) => {
  const { name, email, role, salary } = req.body;

  if (!name || !email || !role || salary === undefined) {
    return res.status(400).json({
      success: false,
      message: "Please provide name, email, role and salary"
    });
  }

  const newEmployee = addEmployee({
    name,
    email,
    role,
    salary: Number(salary)
  });

  res.status(201).json({
    success: true,
    message: "Employee created successfully",
    data: newEmployee
  });
};

// PUT update employee
export const editEmployee = (req, res) => {
  const updatedEmployee = updateEmployee(
    req.params.id,
    req.body
  );

  if (!updatedEmployee) {
    return res.status(404).json({
      success: false,
      message: "Employee not found"
    });
  }

  res.status(200).json({
    success: true,
    message: "Employee updated successfully",
    data: updatedEmployee
  });
};

// DELETE employee
export const removeEmployee = (req, res) => {
  const deletedEmployee = deleteEmployee(req.params.id);

  if (!deletedEmployee) {
    return res.status(404).json({
      success: false,
      message: "Employee not found"
    });
  }

  res.status(200).json({
    success: true,
    message: "Employee deleted successfully",
    data: deletedEmployee
  });
};