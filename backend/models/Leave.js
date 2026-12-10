import mongoose from "mongoose";

const leaveSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
    leaveType: {
      type: String,
      enum: ["Casual", "Sick", "Earned", "Unpaid"],
      required: true,
    },
    fromDate: { type: String, required: true }, // "YYYY-MM-DD"
    toDate: { type: String, required: true },
    isHalfDay: { type: Boolean, default: false },
    halfDayPeriod: { type: String, enum: ["Morning", "Afternoon", null], default: null },
    days: { type: Number, required: true }, // computed on save
    reason: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewNote: { type: String, default: "" },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Query patterns: pending lists, dashboard "on leave today", per-employee lookups
leaveSchema.index({ status: 1, createdAt: 1 });
leaveSchema.index({ status: 1, fromDate: 1, toDate: 1 });
leaveSchema.index({ employee: 1, status: 1 });

export default mongoose.model("Leave", leaveSchema);
