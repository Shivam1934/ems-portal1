import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true }, // "ATTENDANCE_MANUAL_EDIT", "EMPLOYEE_ARCHIVE" …
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetModel: { type: String }, // "Employee", "Attendance" …
    targetId: { type: mongoose.Schema.Types.ObjectId },
    before: { type: mongoose.Schema.Types.Mixed },
    after: { type: mongoose.Schema.Types.Mixed },
    reason: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("AuditLog", auditLogSchema);
