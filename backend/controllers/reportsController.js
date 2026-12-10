import Employee from "../models/Employee.js";
import Attendance from "../models/Attendance.js";
import Leave from "../models/Leave.js";
import Settings from "../models/Settings.js";
import Holiday from "../models/Holiday.js";
import { countWorkingDays, computeNetPay } from "../utils/attendanceUtils.js";

async function getSettings() {
  let s = await Settings.findOne();
  if (!s) s = await Settings.create({});
  return s;
}

// GET /api/reports/headcount
export const headcountReport = async (req, res) => {
  try {
    const data = await Employee.aggregate([
      {
        $group: {
          _id: { department: "$department", status: "$status", type: "$employmentType" },
          count: { $sum: 1 },
        },
      },
    ]);
    const deptIds = [...new Set(data.map((d) => d._id.department?.toString()).filter(Boolean))];
    const { default: Department } = await import("../models/Department.js");
    const depts = await Department.find({ _id: { $in: deptIds } }, { name: 1 });
    const deptMap = {};
    depts.forEach((d) => { deptMap[d._id.toString()] = d.name; });
    const result = data.map((d) => ({
      department: deptMap[d._id.department?.toString()] || "Unknown",
      status: d._id.status,
      employmentType: d._id.type,
      count: d.count,
    }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/reports/attendance-monthly?year=&month=&department=
export const attendanceMonthlyReport = async (req, res) => {
  try {
    const { year, month, department } = req.query;
    const y = parseInt(year), m = parseInt(month);
    const from = `${y}-${String(m).padStart(2, "0")}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const to = `${y}-${String(m).padStart(2, "0")}-${lastDay}`;

    const settings = await getSettings();
    const holidays = await Holiday.find({ date: { $gte: from, $lte: to } });
    const workingDays = countWorkingDays(from, to, settings, holidays);

    const empFilter = { status: "Active" };
    if (department) empFilter.department = department;
    const employees = await Employee.find(empFilter)
      .populate("department", "name").sort({ empId: 1 });

    const empIds = employees.map((e) => e._id);
    const records = await Attendance.find({
      employee: { $in: empIds },
      date: { $gte: from, $lte: to },
    });

    const recMap = {};
    records.forEach((r) => {
      const eid = r.employee.toString();
      if (!recMap[eid]) recMap[eid] = [];
      recMap[eid].push(r);
    });

    const data = employees.map((emp) => {
      const recs = recMap[emp._id.toString()] || [];
      const present = recs.filter((r) => ["Present", "Late"].includes(r.status)).length;
      const late = recs.filter((r) => r.status === "Late").length;
      const halfDay = recs.filter((r) => r.status === "Half Day").length;
      const leave = recs.filter((r) => r.status === "On Leave").length;
      const absent = workingDays - present - halfDay - leave;
      const attendancePct = workingDays > 0 ? Math.round((present / workingDays) * 100) : 0;
      return {
        empId: emp.empId, name: emp.name,
        department: emp.department?.name,
        workingDays, present, late, halfDay, leave,
        absent: Math.max(0, absent), attendancePct,
      };
    });
    res.json({ success: true, data, workingDays, from, to });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/reports/payroll?year=&month=
export const payrollReport = async (req, res) => {
  try {
    const { year, month, department } = req.query;
    const y = parseInt(year), m = parseInt(month);
    const from = `${y}-${String(m).padStart(2, "0")}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const to = `${y}-${String(m).padStart(2, "0")}-${lastDay}`;

    const settings = await getSettings();
    const holidays = await Holiday.find({ date: { $gte: from, $lte: to } });
    const workingDays = countWorkingDays(from, to, settings, holidays);

    const empFilter = { status: "Active" };
    if (department) empFilter.department = department;
    const employees = await Employee.find(empFilter)
      .populate("department", "name").sort({ empId: 1 });

    const empIds = employees.map((e) => e._id);
    const records = await Attendance.find({
      employee: { $in: empIds },
      date: { $gte: from, $lte: to },
    });
    const recMap = {};
    records.forEach((r) => {
      const eid = r.employee.toString();
      if (!recMap[eid]) recMap[eid] = [];
      recMap[eid].push(r);
    });

    // Leaves approved for this period
    const leaves = await Leave.find({
      employee: { $in: empIds },
      status: "Approved",
      leaveType: { $ne: "Unpaid" },
      fromDate: { $lte: to }, toDate: { $gte: from },
    });
    const leaveMap = {};
    leaves.forEach((l) => {
      const eid = l.employee.toString();
      leaveMap[eid] = (leaveMap[eid] || 0) + l.days;
    });

    let grandTotal = 0;
    const data = employees.map((emp) => {
      const recs = recMap[emp._id.toString()] || [];
      const presentDays = recs.filter((r) => ["Present", "Late"].includes(r.status)).length;
      const paidLeaveDays = leaveMap[emp._id.toString()] || 0;
      const unpaidAbsent = Math.max(0, workingDays - presentDays - paidLeaveDays);
      const salaryRupees = emp.salaryPaise / 100;
      const payroll = computeNetPay({ salaryRupees, workingDays, presentDays, leaveDays: paidLeaveDays, unpaidAbsent });
      grandTotal += payroll.net;
      return {
        empId: emp.empId, name: emp.name,
        department: emp.department?.name,
        salary: salaryRupees, workingDays, presentDays, paidLeaveDays, unpaidAbsent,
        ...payroll,
      };
    });

    res.json({ success: true, data, workingDays, grandTotal, from, to });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/reports/joiners-exits?from=&to=
export const joinersExitsReport = async (req, res) => {
  try {
    const { from, to } = req.query;
    const [joiners, exits] = await Promise.all([
      Employee.find({ dateOfJoining: { $gte: new Date(from), $lte: new Date(to) } })
        .populate("department", "name").sort({ dateOfJoining: 1 }),
      Employee.find({ exitDate: { $gte: new Date(from), $lte: new Date(to) } })
        .populate("department", "name").sort({ exitDate: 1 }),
    ]);
    res.json({ success: true, joiners, exits });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
