import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
    date: { type: String, required: true }, // "YYYY-MM-DD" for easy daily queries
    checkIn: { type: Date, default: null },  // UTC timestamp
    checkOut: { type: Date, default: null }, // UTC timestamp
    workedMinutes: { type: Number, default: 0 },
    overtimeMinutes: { type: Number, default: 0 },
    // Computed by nightly job or on checkout
    status: {
      type: String,
      enum: ["Present", "Late", "Half Day", "Absent", "On Leave", "Holiday", "Weekly Off"],
      default: "Absent",
    },
    isManualEntry: { type: Boolean, default: false },
    manualEntryBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    manualReason: { type: String, default: "" },
  },
  { timestamps: true }
);

// One record per employee per date
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });

// Dashboard / reports query by date range
attendanceSchema.index({ date: 1, status: 1 });

export default mongoose.model("Attendance", attendanceSchema);
