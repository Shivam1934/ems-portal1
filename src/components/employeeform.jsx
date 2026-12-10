import { useEffect, useState } from "react";

const EMPTY = {
  name: "", email: "", phone: "", department: "",
  designation: "", salary: "", status: "Active",
  employmentType: "Full-time", dateOfJoining: "", address: "",
};

export default function EmployeeForm({ employee, departments = [], onSubmit, onCancel, apiError }) {
  const [form, setForm]   = useState(EMPTY);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm(employee ? { ...EMPTY, ...employee } : EMPTY);
    setErrors({});
  }, [employee]);

  const set = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: "" }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim() || form.name.trim().length < 3) errs.name = "At least 3 characters";
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(form.email.trim())) errs.email = "Invalid email";
    const phoneRe = /^[6-9]\d{9}$/;
    if (!phoneRe.test(form.phone.trim())) errs.phone = "10-digit Indian mobile number";
    if (!form.department) errs.department = "Required";
    if (!form.designation.trim()) errs.designation = "Required";
    if (!form.salary || isNaN(form.salary) || Number(form.salary) <= 0) errs.salary = "Positive number";
    if (!form.dateOfJoining) errs.dateOfJoining = "Required";
    else if (new Date(form.dateOfJoining) > new Date()) errs.dateOfJoining = "Cannot be in the future";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      department: form.department,
      designation: form.designation.trim(),
      salary: Number(form.salary),
      status: form.status,
      employmentType: form.employmentType,
      dateOfJoining: form.dateOfJoining,
      address: form.address.trim(),
    });
  };

  const F = ({ id, label, error, children }) => (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>{label}</label>
      {children}
      {error && <span className="form-error">{error}</span>}
    </div>
  );

  return (
    <div className="form-container" style={{ marginBottom: 24 }}>
      <div className="form-header">
        <h2 className="form-title">{employee ? "Edit Employee" : "Add Employee"}</h2>
        <button type="button" className="form-close" onClick={onCancel}>×</button>
      </div>

      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <F id="name" label="Full Name *" error={errors.name}>
            <input id="name" name="name" type="text" className="form-input"
              placeholder="e.g. Rahul Sharma" value={form.name} onChange={set} />
          </F>
          <F id="email" label="Email *" error={errors.email}>
            <input id="email" name="email" type="email" className="form-input"
              placeholder="rahul@company.com" value={form.email} onChange={set} />
          </F>
          <F id="phone" label="Mobile *" error={errors.phone}>
            <input id="phone" name="phone" type="tel" className="form-input"
              placeholder="10-digit mobile" value={form.phone} onChange={set} />
          </F>
          <F id="department" label="Department *" error={errors.department}>
            <select id="department" name="department" className="form-select" value={form.department} onChange={set}>
              <option value="">Select…</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>{d.name}</option>
              ))}
            </select>
          </F>
          <F id="designation" label="Designation *" error={errors.designation}>
            <input id="designation" name="designation" type="text" className="form-input"
              placeholder="e.g. Senior Developer" value={form.designation} onChange={set} />
          </F>
          <F id="employmentType" label="Employment Type">
            <select id="employmentType" name="employmentType" className="form-select" value={form.employmentType} onChange={set}>
              {["Full-time","Part-time","Intern","Contract"].map((t) => <option key={t}>{t}</option>)}
            </select>
          </F>
          <F id="salary" label="Monthly Salary (₹) *" error={errors.salary}>
            <input id="salary" name="salary" type="number" min="1" className="form-input"
              placeholder="45000" value={form.salary} onChange={set} />
          </F>
          <F id="dateOfJoining" label="Date of Joining *" error={errors.dateOfJoining}>
            <input id="dateOfJoining" name="dateOfJoining" type="date" className="form-input"
              max={new Date().toISOString().slice(0,10)} value={form.dateOfJoining} onChange={set} />
          </F>
          <F id="status" label="Status">
            <select id="status" name="status" className="form-select" value={form.status} onChange={set}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </F>
          <F id="address" label="Address">
            <input id="address" name="address" type="text" className="form-input"
              placeholder="City, State" value={form.address} onChange={set} />
          </F>
        </div>

        <div className="form-actions">
          {apiError && <span className="form-error" style={{ marginRight: "auto" }}>{apiError}</span>}
          <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn-primary">{employee ? "Save Changes" : "Add Employee"}</button>
        </div>
      </form>
    </div>
  );
}
