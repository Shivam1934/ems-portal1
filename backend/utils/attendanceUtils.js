/**
 * Pure business logic for attendance — no DB calls here.
 * All times in UTC internally, displayed in IST (UTC+5:30).
 */

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function toIST(utcDate) {
  return new Date(utcDate.getTime() + IST_OFFSET_MS);
}

export function todayIST() {
  const ist = toIST(new Date());
  return ist.toISOString().slice(0, 10); // "YYYY-MM-DD"
}

export function formatDateIST(dateStr) {
  // "YYYY-MM-DD" → "DD/MM/YYYY"
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

/**
 * Compute attendance status from worked minutes and settings.
 */
export function computeStatus({ workedMinutes, isLate, isHoliday, isWeeklyOff, isOnLeave, settings }) {
  if (isHoliday) return "Holiday";
  if (isWeeklyOff) return "Weekly Off";
  if (isOnLeave) return "On Leave";
  if (workedMinutes === 0) return "Absent";
  if (workedMinutes >= settings.fullDayMinutes) return isLate ? "Late" : "Present";
  if (workedMinutes >= settings.halfDayMinutes) return "Half Day";
  return "Absent";
}

/**
 * Is a given ISO date string (YYYY-MM-DD) a weekly off per settings?
 */
export function isWeeklyOff(dateStr, settings) {
  const day = new Date(dateStr + "T00:00:00Z").getUTCDay();
  return settings.weeklyOffs.includes(day);
}

/**
 * Count working days in a date range, excluding weekends and holidays.
 */
export function countWorkingDays(fromStr, toStr, settings, holidays) {
  const holidaySet = new Set(holidays.map((h) => h.date));
  let count = 0;
  let cur = new Date(fromStr + "T00:00:00Z");
  const end = new Date(toStr + "T00:00:00Z");
  while (cur <= end) {
    const dateStr = cur.toISOString().slice(0, 10);
    if (!isWeeklyOff(dateStr, settings) && !holidaySet.has(dateStr)) count++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return count;
}

/**
 * Is the check-in time late per settings?
 * settings.workStartTime = "09:30", settings.graceMinutes = 15
 * checkIn is a UTC Date.
 */
export function checkIsLate(checkIn, settings) {
  const ist = toIST(checkIn);
  const [h, m] = settings.workStartTime.split(":").map(Number);
  const startMinutes = h * 60 + m + settings.graceMinutes;
  const checkInMinutes = ist.getHours() * 60 + ist.getMinutes();
  return checkInMinutes > startMinutes;
}

/**
 * Net payable calculation for a month.
 * salary in rupees, workingDays = number of paid days in month.
 */
export function computeNetPay({ salaryRupees, workingDays, presentDays, leaveDays, unpaidAbsent }) {
  if (workingDays === 0) return { gross: salaryRupees, deduction: 0, net: salaryRupees };
  const perDay = salaryRupees / workingDays;
  const deduction = Math.round(unpaidAbsent * perDay);
  return {
    gross: salaryRupees,
    perDay: Math.round(perDay),
    unpaidAbsent,
    deduction,
    net: salaryRupees - deduction,
  };
}
