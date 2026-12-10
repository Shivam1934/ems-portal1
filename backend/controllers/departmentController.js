import Department from "../models/Department.js";
import Employee from "../models/Employee.js";

export const getDepartments = async (req, res) => {
  try {
    const depts = await Department.find().populate("head", "name empId").sort({ name: 1 });
    // Live headcount
    const counts = await Employee.aggregate([
      { $group: { _id: "$department", total: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ["$status", "Active"] }, 1, 0] } } } },
    ]);
    const countMap = {};
    counts.forEach((c) => { countMap[c._id.toString()] = c; });

    const data = depts.map((d) => {
      const c = countMap[d._id.toString()] || { total: 0, active: 0 };
      return { ...d.toObject(), totalEmployees: c.total, activeEmployees: c.active };
    });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createDepartment = async (req, res) => {
  try {
    const dept = await Department.create(req.body);
    res.status(201).json({ success: true, data: dept });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success: false, message: "Department name already exists" });
    res.status(400).json({ success: false, message: err.message });
  }
};

export const updateDepartment = async (req, res) => {
  try {
    const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!dept) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: dept });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const deleteDepartment = async (req, res) => {
  try {
    const active = await Employee.countDocuments({ department: req.params.id, status: "Active" });
    if (active > 0)
      return res.status(400).json({ success: false, message: `Cannot delete: ${active} active employee(s) still in this department` });
    await Department.findByIdAndDelete(req.params.id);
    res.json({ success: true, data: {} });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
