import Leave from "../models/Leave.js";
import Holiday from "../models/Holiday.js";
import Settings from "../models/Settings.js";
import { isWeeklyOff } from "../utils/attendanceUtils.js";

async function getSettings() {
  let s = await Settings.findOne();
  if (!s) s = await Settings.create({});
  return s;
}

// Count actual leave days excluding weekends and holidays
async function computeLeaveDays(fromStr, toStr, settings) {
  const holidays = await Holiday.find({ date: { $gte: fromStr, $lte: toStr } });
  const holidaySet = new Set(holidays.map((h) => h.date));
  let days = 0;
  let cur = new Date(fromStr + "T00:00:00Z");
  const end = new Date(toStr + "T00:00:00Z");
  while (cur <= end) {
    const d = cur.toISOString().slice(0, 10);
    if (!isWeeklyOff(d, settings) && !holidaySet.has(d)) days++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return days;
}

// Count approved leave days taken in a year per type for an employee
async function balanceUsed(employeeId, leaveType, year) {
  const from = `${year}-01-01`, to = `${year}-12-31`;
  const records = await Leave.find({
    employee: employeeId, leaveType, status: "Approved",
    fromDate: { $gte: from }, toDate: { $lte: to },
  });
  return records.reduce((sum, r) => sum + r.days, 0);
}

export const getLeaves = async (req, res) => {
  try {
    const filter = {};
    if (req.query.employee) filter.employee = req.query.employee;
    if (req.query.status) filter.status = req.query.status;
    const leaves = await Leave.find(filter)
      .populate("employee", "name empId department")
      .populate("reviewedBy", "name")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: leaves });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const applyLeave = async (req, res) => {
  try {
    const { employeeId, leaveType, fromDate, toDate, isHalfDay, halfDayPeriod, reason } = req.body;
    const settings = await getSettings();

    // Overlap check
    const overlap = await Leave.findOne({
      employee: employeeId, status: { $ne: "Rejected" },
      $or: [{ fromDate: { $lte: toDate }, toDate: { $gte: fromDate } }],
    });
    if (overlap)
      return res.status(400).json({ success: false, message: "Overlapping leave request exists" });

    let days = isHalfDay ? 0.5 : await computeLeaveDays(fromDate, toDate, settings);
    if (days <= 0)
      return res.status(400).json({ success: false, message: "No working days in selected range" });

    // Balance check (skip for Unpaid)
    if (leaveType !== "Unpaid") {
      const year = new Date().getFullYear();
      const quota = settings.leaveQuota[leaveType] || 0;
      const used = await balanceUsed(employeeId, leaveType, year);
      if (used + days > quota)
        return res.status(400).json({ success: false, message: `Insufficient ${leaveType} leave balance (${quota - used} remaining)` });
    }

    const leave = await Leave.create({ employee: employeeId, leaveType, fromDate, toDate, isHalfDay, halfDayPeriod, days, reason });
    res.status(201).json({ success: true, data: leave });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const reviewLeave = async (req, res) => {
  try {
    const { status, reviewNote } = req.body;
    if (!["Approved", "Rejected"].includes(status))
      return res.status(400).json({ success: false, message: "Status must be Approved or Rejected" });

    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      { status, reviewNote, reviewedBy: req.user._id, reviewedAt: new Date() },
      { new: true }
    ).populate("employee", "name empId");
    if (!leave) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: leave });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const getLeaveBalance = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const year = new Date().getFullYear();
    const settings = await getSettings();
    const types = ["Casual", "Sick", "Earned", "Unpaid"];
    const balance = {};
    for (const t of types) {
      const quota = settings.leaveQuota[t] || 0;
      const used = await balanceUsed(employeeId, t, year);
      balance[t] = { quota, used, remaining: Math.max(0, quota - used) };
    }
    res.json({ success: true, data: balance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
