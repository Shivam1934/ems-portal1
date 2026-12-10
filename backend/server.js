import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import connectDB from "./config/db.js";

import authRoutes       from "./routes/authRoutes.js";
import employeeRoutes   from "./routes/employeeRoutes.js";
import departmentRoutes from "./routes/departmentRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import leaveRoutes      from "./routes/leaveRoutes.js";
import reportsRoutes    from "./routes/reportsRoutes.js";
import settingsRoutes   from "./routes/settingsRoutes.js";
import dashboardRoutes  from "./routes/dashboardRoutes.js";

await connectDB();

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "*",
  credentials: true,
}));
app.use(express.json());

// DB-alive guard
app.use("/api", (req, res, next) => {
  if (mongoose.connection.readyState !== 1)
    return res.status(503).json({ success: false, message: "Database not connected" });
  next();
});

app.use("/api/auth",        authRoutes);
app.use("/api/employees",   employeeRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/attendance",  attendanceRoutes);
app.use("/api/leaves",      leaveRoutes);
app.use("/api/reports",     reportsRoutes);
app.use("/api/settings",    settingsRoutes);
app.use("/api/dashboard",   dashboardRoutes);

app.get("/", (req, res) => {
  const states = { 0:"disconnected",1:"connected",2:"connecting",3:"disconnecting" };
  res.json({ message: "EMS API", db: states[mongoose.connection.readyState] });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀  Server running at http://localhost:${PORT}`));
