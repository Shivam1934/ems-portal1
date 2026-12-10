import Employee from "../models/Employee.js";
import Attendance from "../models/Attendance.js";
import { todayIST } from "../utils/attendanceUtils.js";

// Generate next EMP ID safely
async function nextEmpId() {
  const last = await Employee.findOne({}, { empId: 1 }).sort({ empId: -1 });
  if (!last || !last.empId) return "EMP001";
  const num = parseInt(last.empId.replace("EMP", ""), 10);
  return `EMP${String(num + 1).padStart(3, "0")}`;
}

export const getEmployees = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.department) filter.department = req.query.department;
    if (req.query.type) filter.employmentType = req.query.type;

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 50);
    const skip = (page - 1) * limit;

    let q = Employee.find(filter)
      .populate("department", "name")
      .populate("reportingManager", "name empId")
      .sort({ empId: 1 })
      .skip(skip)
      .limit(limit);

    if (req.query.search) {
      const s = req.query.search;
      q = Employee.find({
        ...filter,
        $or: [
          { name: { $regex: s, $options: "i" } },
          { email: { $regex: s, $options: "i" } },
          { empId: { $regex: s, $options: "i" } },
        ],
      })
        .populate("department", "name")
        .populate("reportingManager", "name empId")
        .sort({ empId: 1 })
        .skip(skip)
        .limit(limit);
    }

    const [employees, total] = await Promise.all([q, Employee.countDocuments(filter)]);
    res.json({ success: true, data: employees, total, page, limit });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getEmployeeById = async (req, res) => {
  try {
    const emp = await Employee.findById(req.params.id)
      .populate("department", "name")
      .populate("reportingManager", "name empId designation");
    if (!emp) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: emp });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createEmployee = async (req, res) => {
  try {
    const empId = await nextEmpId();
    // Accept salary in rupees from frontend, store as paise
    const { salary, ...rest } = req.body;
    const emp = await Employee.create({ ...rest, empId, salaryPaise: Math.round(salary * 100) });
    await emp.populate("department", "name");
    res.status(201).json({ success: true, data: emp });
  } catch (err) {
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue)[0];
      return res.status(400).json({ success: false, message: `${field} already exists` });
    }
    res.status(400).json({ success: false, message: err.message });
  }
};

export const updateEmployee = async (req, res) => {
  try {
    const { salary, ...rest } = req.body;
    const update = { ...rest };
    if (salary !== undefined) update.salaryPaise = Math.round(salary * 100);

    const emp = await Employee.findByIdAndUpdate(req.params.id, update, {
      new: true, runValidators: true,
    }).populate("department", "name");
    if (!emp) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: emp });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// Soft delete — archive with exit date and reason
export const archiveEmployee = async (req, res) => {
  try {
    const { exitReason } = req.body;
    const emp = await Employee.findByIdAndUpdate(
      req.params.id,
      { status: "Inactive", exitDate: new Date(), exitReason: exitReason || "" },
      { new: true }
    );
    if (!emp) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: emp });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Employee detail: profile + attendance summary + leave balance
export const getEmployeeDetail = async (req, res) => {
  try {
    const emp = await Employee.findById(req.params.id)
      .populate("department", "name")
      .populate("reportingManager", "name empId");
    if (!emp) return res.status(404).json({ success: false, message: "Not found" });

    const today = todayIST();
    const monthStart = today.slice(0, 7) + "-01";
    const attendance = await Attendance.find({
      employee: emp._id,
      date: { $gte: monthStart, $lte: today },
    }).sort({ date: 1 });

    const summary = { present: 0, absent: 0, late: 0, halfDay: 0, leave: 0 };
    attendance.forEach((a) => {
      if (a.status === "Present") summary.present++;
      else if (a.status === "Absent") summary.absent++;
      else if (a.status === "Late") { summary.late++; summary.present++; }
      else if (a.status === "Half Day") summary.halfDay++;
      else if (a.status === "On Leave") summary.leave++;
    });

    res.json({ success: true, data: emp, attendanceSummary: summary });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
