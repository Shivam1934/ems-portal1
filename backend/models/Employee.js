import mongoose from "mongoose";

const employeeSchema = new mongoose.Schema(
  {
    empId: { type: String, unique: true }, // EMP001, EMP002 …
    name: { type: String, required: true, trim: true, minlength: 3 },
    email: {
      type: String, required: true, unique: true,
      trim: true, lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email"],
    },
    phone: {
      type: String, required: true, unique: true,
      match: [/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"],
    },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    designation: { type: String, required: true, trim: true },
    reportingManager: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", default: null },
    dateOfJoining: {
      type: Date, required: true,
      validate: {
        validator: (v) => v <= new Date(),
        message: "Date of joining cannot be in the future",
      },
    },
    dateOfBirth: { type: Date },
    employmentType: {
      type: String,
      enum: ["Full-time", "Part-time", "Intern", "Contract"],
      default: "Full-time",
    },
    // Store salary as integer (paise) to avoid float issues
    salaryPaise: {
      type: Number, required: true,
      min: [100, "Salary must be greater than 0"],
    },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    exitDate: { type: Date, default: null },
    exitReason: { type: String, default: "" },
    address: { type: String, trim: true, default: "" },
    emergencyContact: {
      name: { type: String, default: "" },
      phone: { type: String, default: "" },
      relation: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

// Virtual for salary in rupees
employeeSchema.virtual("salary").get(function () {
  return this.salaryPaise / 100;
});

employeeSchema.set("toJSON", { virtuals: true });
employeeSchema.set("toObject", { virtuals: true });

export default mongoose.model("Employee", employeeSchema);
