import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    // singleton — always fetch the one document
    companyName: { type: String, default: "My Company Pvt Ltd" },
    companyAddress: { type: String, default: "" },
    // Work timing (IST, stored as "HH:MM")
    workStartTime: { type: String, default: "09:30" },
    workEndTime: { type: String, default: "18:30" },
    graceMinutes: { type: Number, default: 15 },
    fullDayMinutes: { type: Number, default: 480 },  // 8 hours
    halfDayMinutes: { type: Number, default: 240 },  // 4 hours
    weeklyOffs: { type: [Number], default: [0, 6] }, // 0=Sun, 6=Sat
    // Leave quotas per year
    leaveQuota: {
      Casual: { type: Number, default: 12 },
      Sick: { type: Number, default: 12 },
      Earned: { type: Number, default: 15 },
      Unpaid: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Settings", settingsSchema);
