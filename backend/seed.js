/**
 * Seed script — run once:  node seed.js
 * Clears and re-populates: users, departments, employees,
 * attendance (last 30 days), holidays (current year), settings.
 */
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User       from "./models/User.js";
import Department from "./models/Department.js";
import Employee   from "./models/Employee.js";
import Attendance from "./models/Attendance.js";
import Holiday    from "./models/Holiday.js";
import Settings   from "./models/Settings.js";
import Leave      from "./models/Leave.js";

await mongoose.connect(process.env.MONGO_URI);
console.log("✅  Connected");

// ── WIPE ──────────────────────────────────────────────────────
await Promise.all([
  User.deleteMany(), Department.deleteMany(), Employee.deleteMany(),
  Attendance.deleteMany(), Holiday.deleteMany(), Settings.deleteMany(),
  Leave.deleteMany(),
]);
console.log("🗑️   Cleared existing data");

// ── SETTINGS ──────────────────────────────────────────────────
await Settings.create({
  companyName: "Intern Technologies Pvt Ltd",
  companyAddress: "5th Floor, Tech Park, Pune, Maharashtra - 411001",
  workStartTime: "09:30",
  workEndTime: "18:30",
  graceMinutes: 15,
  fullDayMinutes: 480,
  halfDayMinutes: 240,
  weeklyOffs: [0, 6],
  leaveQuota: { Casual: 12, Sick: 12, Earned: 15, Unpaid: 0 },
});

// ── DEPARTMENTS ───────────────────────────────────────────────
const deptData = [
  { name: "Development",  description: "Software engineering and product development" },
  { name: "Design",       description: "UI/UX and graphic design" },
  { name: "HR",           description: "Human resources and talent management" },
  { name: "Marketing",    description: "Brand, growth and digital marketing" },
  { name: "Finance",      description: "Accounts, payroll and financial planning" },
  { name: "Operations",   description: "Infrastructure, IT ops and support" },
];
const depts = await Department.insertMany(deptData);
const deptMap = {};
depts.forEach((d) => { deptMap[d.name] = d._id; });
console.log("✅  Departments seeded");

// ── EMPLOYEES ────────────────────────────────────────────────
const empData = [
  { empId:"EMP001", name:"Rahul Sharma",    email:"rahul.sharma@kombee.in",    phone:"9876543210", department:"Development", designation:"Lead Frontend Developer",  employmentType:"Full-time", salary:85000,  status:"Active",   doj:"2021-03-15", dob:"1992-07-20" },
  { empId:"EMP002", name:"Priya Patel",     email:"priya.patel@kombee.in",     phone:"9876543211", department:"HR",          designation:"HR Manager",               employmentType:"Full-time", salary:72000,  status:"Active",   doj:"2020-06-01", dob:"1990-11-05" },
  { empId:"EMP003", name:"Amit Verma",      email:"amit.verma@kombee.in",      phone:"9876543212", department:"Design",      designation:"Senior UI/UX Designer",    employmentType:"Full-time", salary:78000,  status:"Active",   doj:"2021-09-10", dob:"1993-03-14" },
  { empId:"EMP004", name:"Neha Shah",       email:"neha.shah@kombee.in",       phone:"9876543213", department:"Development", designation:"Backend Developer",         employmentType:"Full-time", salary:90000,  status:"Active",   doj:"2022-01-17", dob:"1994-08-22" },
  { empId:"EMP005", name:"Karan Mehta",     email:"karan.mehta@kombee.in",     phone:"9876543214", department:"Marketing",   designation:"Digital Marketing Manager", employmentType:"Full-time", salary:68000,  status:"Active",   doj:"2021-11-01", dob:"1991-12-30" },
  { empId:"EMP006", name:"Sneha Desai",     email:"sneha.desai@kombee.in",     phone:"9876543215", department:"Finance",     designation:"Senior Accountant",         employmentType:"Full-time", salary:75000,  status:"Active",   doj:"2020-08-20", dob:"1989-04-18" },
  { empId:"EMP007", name:"Vikas Joshi",     email:"vikas.joshi@kombee.in",     phone:"9876543216", department:"Development", designation:"DevOps Engineer",           employmentType:"Full-time", salary:95000,  status:"Active",   doj:"2022-04-04", dob:"1990-09-09" },
  { empId:"EMP008", name:"Pooja Nair",      email:"pooja.nair@kombee.in",      phone:"9876543217", department:"Operations",  designation:"IT Support Lead",           employmentType:"Full-time", salary:60000,  status:"Active",   doj:"2021-07-12", dob:"1993-01-25" },
  { empId:"EMP009", name:"Deepak Rao",      email:"deepak.rao@kombee.in",      phone:"9876543218", department:"Development", designation:"Mobile Developer",          employmentType:"Full-time", salary:82000,  status:"Active",   doj:"2023-02-01", dob:"1995-05-11" },
  { empId:"EMP010", name:"Anjali Singh",    email:"anjali.singh@kombee.in",    phone:"9876543219", department:"HR",          designation:"HR Executive",              employmentType:"Full-time", salary:48000,  status:"Active",   doj:"2023-06-15", dob:"1997-10-03" },
  { empId:"EMP011", name:"Mohit Gupta",     email:"mohit.gupta@kombee.in",     phone:"9876543220", department:"Finance",     designation:"Finance Analyst",           employmentType:"Full-time", salary:65000,  status:"Active",   doj:"2022-08-08", dob:"1992-02-14" },
  { empId:"EMP012", name:"Riya Kapoor",     email:"riya.kapoor@kombee.in",     phone:"9876543221", department:"Design",      designation:"Graphic Designer",          employmentType:"Contract",  salary:40000,  status:"Active",   doj:"2024-01-10", dob:"1998-06-07" },
  { empId:"EMP013", name:"Suresh Kumar",    email:"suresh.kumar@kombee.in",    phone:"9876543222", department:"Marketing",   designation:"SEO Specialist",            employmentType:"Full-time", salary:52000,  status:"Inactive", doj:"2020-03-01", dob:"1988-11-19" },
  { empId:"EMP014", name:"Meera Pillai",    email:"meera.pillai@kombee.in",    phone:"9876543223", department:"Development", designation:"QA Engineer",               employmentType:"Full-time", salary:60000,  status:"Active",   doj:"2023-09-01", dob:"1996-07-28" },
  { empId:"EMP015", name:"Arjun Reddy",     email:"arjun.reddy@kombee.in",     phone:"9876543224", department:"Operations",  designation:"System Administrator",      employmentType:"Full-time", salary:70000,  status:"Active",   doj:"2021-05-20", dob:"1991-03-02" },
];

const employees = await Employee.insertMany(
  empData.map((e) => ({
    empId: e.empId,
    name: e.name,
    email: e.email,
    phone: e.phone,
    department: deptMap[e.department],
    designation: e.designation,
    employmentType: e.employmentType,
    salaryPaise: e.salary * 100,
    status: e.status,
    dateOfJoining: new Date(e.doj),
    dateOfBirth: new Date(e.dob),
    address: "Pune, Maharashtra",
    emergencyContact: { name: "Family Member", phone: "9000000000", relation: "Parent" },
  }))
);
console.log(`✅  ${employees.length} employees seeded`);

// Set department heads
await Department.findByIdAndUpdate(deptMap["Development"], { head: employees.find((e) => e.empId === "EMP001")._id });
await Department.findByIdAndUpdate(deptMap["HR"],          { head: employees.find((e) => e.empId === "EMP002")._id });
await Department.findByIdAndUpdate(deptMap["Design"],      { head: employees.find((e) => e.empId === "EMP003")._id });
await Department.findByIdAndUpdate(deptMap["Marketing"],   { head: employees.find((e) => e.empId === "EMP005")._id });
await Department.findByIdAndUpdate(deptMap["Finance"],     { head: employees.find((e) => e.empId === "EMP006")._id });

// ── USERS ─────────────────────────────────────────────────────
await User.create([
  { name: "Super Admin",  email: "admin@kombee.in",  password: "Admin@123",  role: "Admin" },
  { name: "Priya Patel",  email: "hr@kombee.in",     password: "Hr@12345",   role: "HR",     employeeRef: employees.find((e) => e.empId === "EMP002")._id },
  { name: "Rahul Sharma", email: "rahul@kombee.in",  password: "Emp@12345",  role: "Manager",employeeRef: employees.find((e) => e.empId === "EMP001")._id },
]);
console.log("✅  Users seeded  →  admin@kombee.in / Admin@123");

// ── HOLIDAYS 2025 ─────────────────────────────────────────────
const holidays2025 = [
  { date:"2025-01-26", name:"Republic Day" },
  { date:"2025-03-14", name:"Holi" },
  { date:"2025-04-14", name:"Dr. Ambedkar Jayanti" },
  { date:"2025-04-18", name:"Good Friday" },
  { date:"2025-05-01", name:"Maharashtra Day" },
  { date:"2025-08-15", name:"Independence Day" },
  { date:"2025-08-27", name:"Ganesh Chaturthi" },
  { date:"2025-10-02", name:"Gandhi Jayanti" },
  { date:"2025-10-20", name:"Diwali" },
  { date:"2025-10-21", name:"Diwali (Lakshmi Puja)" },
  { date:"2025-11-05", name:"Diwali (Bhai Dooj)" },
  { date:"2025-12-25", name:"Christmas" },
];
await Holiday.insertMany(holidays2025.map((h) => ({ ...h, year: 2025 })));
console.log("✅  Holidays seeded");

// ── ATTENDANCE (last 30 days for active employees) ─────────────
const IST_OFFSET = 5.5 * 60 * 60 * 1000;
const holidayDates = new Set(holidays2025.map((h) => h.date));
const activeEmps = employees.filter((e) => e.status === "Active");

const attendanceDocs = [];
for (let daysAgo = 30; daysAgo >= 1; daysAgo--) {
  const d = new Date(Date.now() - daysAgo * 86400000);
  const dateStr = new Date(d.getTime() + IST_OFFSET).toISOString().slice(0, 10);
  const dow = d.getUTCDay(); // 0=Sun, 6=Sat
  if (dow === 0 || dow === 6) continue; // skip weekends
  if (holidayDates.has(dateStr)) continue; // skip holidays

  for (const emp of activeEmps) {
    const rand = Math.random();
    // 85% present, 5% absent, 5% late, 5% half day
    let status, checkIn = null, checkOut = null, workedMinutes = 0;
    if (rand < 0.85) {
      status = "Present";
      // Check-in between 09:15 and 09:44
      const ciMin = 9 * 60 + 15 + Math.floor(Math.random() * 30);
      const coMin = 18 * 60 + 30 + Math.floor(Math.random() * 60);
      checkIn  = new Date(d.toISOString().slice(0,10) + `T${String(Math.floor(ciMin/60)).padStart(2,"0")}:${String(ciMin%60).padStart(2,"0")}:00+05:30`);
      checkOut = new Date(d.toISOString().slice(0,10) + `T${String(Math.floor(coMin/60)).padStart(2,"0")}:${String(coMin%60).padStart(2,"0")}:00+05:30`);
      workedMinutes = coMin - ciMin;
    } else if (rand < 0.90) {
      status = "Late";
      const ciMin = 10 * 60 + Math.floor(Math.random() * 90);
      const coMin = 18 * 60 + 30 + Math.floor(Math.random() * 30);
      checkIn  = new Date(d.toISOString().slice(0,10) + `T${String(Math.floor(ciMin/60)).padStart(2,"0")}:${String(ciMin%60).padStart(2,"0")}:00+05:30`);
      checkOut = new Date(d.toISOString().slice(0,10) + `T${String(Math.floor(coMin/60)).padStart(2,"0")}:${String(coMin%60).padStart(2,"0")}:00+05:30`);
      workedMinutes = coMin - ciMin;
    } else if (rand < 0.95) {
      status = "Half Day";
      workedMinutes = 240;
    } else {
      status = "Absent";
    }
    attendanceDocs.push({ employee: emp._id, date: dateStr, status, checkIn, checkOut, workedMinutes });
  }
}
await Attendance.insertMany(attendanceDocs);
console.log(`✅  ${attendanceDocs.length} attendance records seeded`);

// ── SAMPLE LEAVE REQUESTS ─────────────────────────────────────
const empRef = (id) => employees.find((e) => e.empId === id)._id;
await Leave.insertMany([
  { employee: empRef("EMP004"), leaveType: "Casual",  fromDate: "2025-06-02", toDate: "2025-06-02", days: 1,   reason: "Personal work",        status: "Approved" },
  { employee: empRef("EMP007"), leaveType: "Sick",    fromDate: "2025-05-20", toDate: "2025-05-21", days: 2,   reason: "Fever",                 status: "Approved" },
  { employee: empRef("EMP009"), leaveType: "Earned",  fromDate: "2025-06-16", toDate: "2025-06-20", days: 5,   reason: "Family vacation",        status: "Pending" },
  { employee: empRef("EMP010"), leaveType: "Casual",  fromDate: "2025-06-05", toDate: "2025-06-05", days: 1,   reason: "Medical appointment",    status: "Pending" },
  { employee: empRef("EMP014"), leaveType: "Sick",    fromDate: "2025-05-28", toDate: "2025-05-28", days: 1,   reason: "Not feeling well",       status: "Rejected" },
]);
console.log("✅  Leave requests seeded");

await mongoose.disconnect();
console.log("\n🎉  Seed complete!\n");
console.log("   Login credentials:");
console.log("   Admin   →  admin@kombee.in  /  Admin@123");
console.log("   HR      →  hr@kombee.in     /  Hr@12345");
console.log("   Manager →  rahul@kombee.in  /  Emp@12345\n");
