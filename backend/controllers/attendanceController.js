import Attendance from "../models/Attendance.js";
import Leave from "../models/Leave.js";
import Holiday from "../models/Holiday.js";
import Employee from "../models/Employee.js";
import AuditLog from "../models/AuditLog.js";
import Settings from "../models/Settings.js";
import {
  todayIST, checkIsLate, computeStatus, isWeeklyOff,
} from "../utils/attendanceUtils.js";

async function getSettings() {
  let s = await Settings.findOne();
  if (!s) s = await Settings.create({});
  return s;
}

// GET /api/attendance?date=YYYY-MM-DD&department=id&page=1
export const getAttendance = async (req, res) => {
  try {
    const date = req.query.date || todayIST();
    const filter = { date };
    if (req.query.employee) filter.employee = req.query.employee;

    let empFilter = { status: "Active" };
    if (req.query.department) empFilter.department = req.query.department;

    const employees = await Employee.find(empFilter).populate("department", "name").sort({ name: 1 });

    // Fetch attendance records for those employees on that date
    const empIds = employees.map((e) => e._id);
    const records = await Attendance.find({ date, employee: { $in: empIds } });
    const recMap = {};
    records.forEach((r) => { recMap[r.employee.toString()] = r; });

    const data = employees.map((emp) => {
      const rec = recMap[emp._id.toString()];
      return {
        employee: { _id: emp._id, empId: emp.empId, name: emp.name, department: emp.department },
        attendance: rec || { status: "Absent", checkIn: null, checkOut: null, workedMinutes: 0 },
      };
    });

    res.json({ success: true, date, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/attendance/checkin  { employeeId }
export const checkIn = async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = todayIST();
    const settings = await getSettings();
    const holidays = await Holiday.find({ date });

    const existing = await Attendance.findOne({ employee: employeeId, date });
    if (existing && existing.checkIn)
      return res.status(400).json({ success: false, message: "Already checked in today" });

    const now = new Date();
    const isHoliday = holidays.length > 0;
    const isOff = isWeeklyOff(date, settings);

    let status = isHoliday ? "Holiday" : isOff ? "Weekly Off" : "Present";
    const late = !isHoliday && !isOff ? checkIsLate(now, settings) : false;
    if (late) status = "Late";

    const rec = await Attendance.findOneAndUpdate(
      { employee: employeeId, date },
      { checkIn: now, status, isManualEntry: false },
      { upsert: true, new: true }
    );
    res.status(201).json({ success: true, data: rec });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/attendance/checkout  { employeeId }
export const checkOut = async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = todayIST();
    const settings = await getSettings();
    const rec = await Attendance.findOne({ employee: employeeId, date });

    if (!rec || !rec.checkIn)
      return res.status(400).json({ success: false, message: "No check-in found for today" });
    if (rec.checkOut)
      return res.status(400).json({ success: false, message: "Already checked out" });

    const now = new Date();
    const workedMs = now - rec.checkIn;
    const workedMinutes = Math.floor(workedMs / 60000);
    const stdMinutes = settings.fullDayMinutes;
    const overtimeMinutes = Math.max(0, workedMinutes - stdMinutes);

    const isLate = rec.status === "Late";
    const status = computeStatus({
      workedMinutes, isLate, isHoliday: rec.status === "Holiday",
      isWeeklyOff: rec.status === "Weekly Off", isOnLeave: false, settings,
    });

    rec.checkOut = now;
    rec.workedMinutes = workedMinutes;
    rec.overtimeMinutes = overtimeMinutes;
    rec.status = status;
    await rec.save();
    res.json({ success: true, data: rec });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/attendance/manual  — HR manually marks/corrects
export const manualAttendance = async (req, res) => {
  try {
    const { employeeId, date, status, checkIn, checkOut, reason } = req.body;
    if (!reason)
      return res.status(400).json({ success: false, message: "Reason is required for manual entry" });

    const before = await Attendance.findOne({ employee: employeeId, date });
    const rec = await Attendance.findOneAndUpdate(
      { employee: employeeId, date },
      {
        status, isManualEntry: true, manualEntryBy: req.user._id, manualReason: reason,
        ...(checkIn && { checkIn: new Date(checkIn) }),
        ...(checkOut && { checkOut: new Date(checkOut) }),
      },
      { upsert: true, new: true }
    );

    await AuditLog.create({
      action: "ATTENDANCE_MANUAL_EDIT", performedBy: req.user._id,
      targetModel: "Attendance", targetId: rec._id,
      before, after: rec, reason,
    });

    res.json({ success: true, data: rec });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/attendance/monthly?employeeId=&year=&month=
export const monthlyReport = async (req, res) => {
  try {
    const { employeeId, year, month } = req.query;
    const y = parseInt(year), m = parseInt(month);
    const from = `${y}-${String(m).padStart(2, "0")}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const to = `${y}-${String(m).padStart(2, "0")}-${lastDay}`;

    const records = await Attendance.find({
      employee: employeeId,
      date: { $gte: from, $lte: to },
    }).sort({ date: 1 });

    res.json({ success: true, data: records, from, to });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
