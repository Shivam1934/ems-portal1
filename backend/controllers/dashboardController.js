import Employee from "../models/Employee.js";
import Attendance from "../models/Attendance.js";
import Leave from "../models/Leave.js";
import Department from "../models/Department.js";
import Holiday from "../models/Holiday.js";
import Settings from "../models/Settings.js";
import AuditLog from "../models/AuditLog.js";
import { todayIST, isWeeklyOff, toIST } from "../utils/attendanceUtils.js";

async function getSettings() {
  let s = await Settings.findOne();
  if (!s) s = await Settings.create({});
  return s;
}

/**
 * Compute today's attendance breakdown accurately.
 *
 * Rules:
 * - If today is a holiday → all active employees count as "Holiday", 0 absent.
 * - If today is a weekly off → all active employees count as "Weekly Off", 0 absent.
 * - Otherwise:
 *   - Present  = check-in exists and status is Present.
 *   - Late     = check-in exists and status is Late.
 *   - On Leave = approved leave covers today, no check-in.
 *   - Not Marked = no check-in, no leave, and current IST time is BEFORE the
 *                  workEndTime + graceMinutes cutoff.
 *   - Absent   = no check-in, no leave, current IST time is AFTER the cutoff.
 *
 * Present + Late + On Leave + Not Marked + Absent = active employee count.
 */
export function computeTodayAttendance({ activeCount, records, approvedLeaveEmpIds, settings, isHoliday, isOff, nowIST }) {
  if (isHoliday) return { present: 0, late: 0, onLeave: 0, notMarked: 0, absent: 0, holiday: activeCount, weeklyOff: 0 };
  if (isOff)     return { present: 0, late: 0, onLeave: 0, notMarked: 0, absent: 0, holiday: 0, weeklyOff: activeCount };

  // Cut-off: workEndTime in IST
  const [eh, em] = settings.workEndTime.split(":").map(Number);
  const cutoffMinutes = eh * 60 + em;
  const nowMinutes = nowIST.getUTCHours() * 60 + nowIST.getUTCMinutes();
  const pastCutoff = nowMinutes >= cutoffMinutes;

  const checkedInIds = new Set();
  let present = 0, late = 0;

  records.forEach((r) => {
    if (r.checkIn) {
      checkedInIds.add(r.employee.toString());
      if (r.status === "Late") late++;
      else present++;
    }
  });

  const onLeaveIds = new Set(
    approvedLeaveEmpIds.filter((id) => !checkedInIds.has(id.toString()))
  );
  const onLeave = onLeaveIds.size;

  const unmarkedCount = activeCount - checkedInIds.size - onLeave;
  const notMarked = pastCutoff ? 0 : Math.max(0, unmarkedCount);
  const absent    = pastCutoff ? Math.max(0, unmarkedCount) : 0;

  return { present, late, onLeave, notMarked, absent, holiday: 0, weeklyOff: 0 };
}

export const getDashboardStats = async (req, res) => {
  try {
    const today   = todayIST();
    const now     = new Date();
    const nowIST  = toIST(now);
    const monthStart = today.slice(0, 7) + "-01";

    const [settings, activeEmployees, totalEmployees, inactiveEmployees, totalDepartments,
           todayHolidays, pendingLeaves, newJoiners] = await Promise.all([
      getSettings(),
      Employee.countDocuments({ status: "Active" }),
      Employee.countDocuments(),
      Employee.countDocuments({ status: "Inactive" }),
      Department.countDocuments(),
      Holiday.find({ date: today }),
      Leave.countDocuments({ status: "Pending" }),
      Employee.countDocuments({ dateOfJoining: { $gte: new Date(monthStart), $lte: now } }),
    ]);

    const isHol = todayHolidays.length > 0;
    const isOff = isWeeklyOff(today, settings);

    // Attendance records for today
    const todayRecords = await Attendance.find({ date: today });

    // Approved leaves covering today
    const todayLeaves = await Leave.find({
      status: "Approved",
      fromDate: { $lte: today },
      toDate: { $gte: today },
    }, { employee: 1 });
    const approvedLeaveEmpIds = todayLeaves.map((l) => l.employee.toString());

    const attendance = computeTodayAttendance({
      activeCount: activeEmployees,
      records: todayRecords,
      approvedLeaveEmpIds,
      settings,
      isHoliday: isHol,
      isOff,
      nowIST,
    });

    // Dept headcount
    const deptCounts = await Employee.aggregate([
      { $match: { status: "Active" } },
      { $group: { _id: "$department", count: { $sum: 1 } } },
    ]);
    const deptIds = deptCounts.map((d) => d._id);
    const depts   = await Department.find({ _id: { $in: deptIds } }, { name: 1 });
    const deptMap = {};
    depts.forEach((d) => { deptMap[d._id.toString()] = d.name; });
    const headcountByDept = deptCounts
      .map((d) => ({ name: deptMap[d._id.toString()] || "Unknown", count: d.count }))
      .sort((a, b) => b.count - a.count);

    // Pending leave list (first 10)
    const pendingLeaveList = await Leave.find({ status: "Pending" })
      .populate("employee", "name empId")
      .sort({ createdAt: 1 })
      .limit(10);

    // Recent audit log / activity (last 8 entries across employee creates + leave reviews + attendance edits)
    const recentActivity = await AuditLog.find()
      .populate("performedBy", "name")
      .sort({ createdAt: -1 })
      .limit(8);

    // Upcoming 30 days
    const upcomingBirthdays     = await getUpcoming("dateOfBirth",    30);
    const upcomingAnniversaries = await getUpcoming("dateOfJoining",  30);
    const upcomingHolidays      = await getUpcomingHolidays(30, today);

    // Attendance rate (present+late / active, only on working days)
    const attendanceRate = (isHol || isOff || activeEmployees === 0)
      ? null
      : Math.round(((attendance.present + attendance.late) / activeEmployees) * 100);

    // Last 7 working days bar data
    const sevenDay = await buildSevenDayData(today, settings);

    res.json({
      success: true,
      data: {
        // Workforce
        totalEmployees, activeEmployees, inactiveEmployees, totalDepartments,
        // Today
        today, isHoliday: isHol, isWeeklyOff: isOff,
        todayHolidayName: todayHolidays[0]?.name || null,
        ...attendance,
        attendanceRate,
        // Month
        newJoinersThisMonth: newJoiners, pendingLeaves,
        // Lists
        pendingLeaveList,
        headcountByDept,
        recentActivity,
        // Charts
        sevenDay,
        // Upcoming
        upcomingBirthdays, upcomingAnniversaries, upcomingHolidays,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Route for approving/rejecting leave directly from dashboard ──
export const reviewLeaveFromDashboard = async (req, res) => {
  try {
    const { status, reviewNote } = req.body;
    if (!["Approved", "Rejected"].includes(status))
      return res.status(400).json({ success: false, message: "Invalid status" });

    const Leave_ = (await import("../models/Leave.js")).default;
    const leave = await Leave_.findByIdAndUpdate(
      req.params.id,
      { status, reviewNote: reviewNote || "", reviewedBy: req.user._id, reviewedAt: new Date() },
      { new: true }
    ).populate("employee", "name empId");

    if (!leave) return res.status(404).json({ success: false, message: "Not found" });

    await AuditLog.create({
      action: `LEAVE_${status.toUpperCase()}`,
      performedBy: req.user._id,
      targetModel: "Leave", targetId: leave._id,
      after: { status }, reason: reviewNote || "",
    });

    res.json({ success: true, data: leave });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ── Helpers ──────────────────────────────────────────────────────
async function getUpcoming(field, days) {
  const employees = await Employee.find(
    { status: "Active", [field]: { $ne: null } },
    { name: 1, empId: 1, [field]: 1, department: 1 }
  ).populate("department", "name");

  const todayUTC = new Date();
  return employees
    .filter((emp) => {
      const d = new Date(emp[field]);
      const thisYear = new Date(todayUTC.getFullYear(), d.getMonth(), d.getDate());
      const nextYear = new Date(todayUTC.getFullYear() + 1, d.getMonth(), d.getDate());
      const diff = (thisYear >= todayUTC ? thisYear - todayUTC : nextYear - todayUTC) / 86400000;
      return diff >= 0 && diff <= days;
    })
    .map((e) => ({
      name: e.name, empId: e.empId,
      date: e[field],
      department: e.department?.name,
    }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

async function getUpcomingHolidays(days, todayStr) {
  const future = new Date(todayStr);
  future.setDate(future.getDate() + days);
  const futureStr = future.toISOString().slice(0, 10);
  return Holiday.find({ date: { $gte: todayStr, $lte: futureStr } }).sort({ date: 1 });
}

async function buildSevenDayData(todayStr, settings) {
  const days = [];
  const cur  = new Date(todayStr + "T00:00:00Z");
  const from = new Date(cur);
  from.setUTCDate(from.getUTCDate() - 6);
  const fromStr = from.toISOString().slice(0, 10);

  // Single query for the whole 7-day window
  const records = await Attendance.find({ date: { $gte: fromStr, $lte: todayStr } });

  for (let i = 6; i >= 0; i--) {
    const d = new Date(cur);
    d.setUTCDate(d.getUTCDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const dow = d.getUTCDay();
    if (settings.weeklyOffs.includes(dow)) continue;

    const dayRecords = records.filter((r) => r.date === dateStr);
    const present = dayRecords.filter((r) => ["Present","Late"].includes(r.status)).length;
    const absent  = dayRecords.filter((r) => r.status === "Absent").length;
    const label   = d.toLocaleDateString("en-IN", { weekday:"short", timeZone:"UTC" });
    days.push({ dateStr, label, present, absent });
  }
  return days;
}
