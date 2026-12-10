import { useEffect, useState, useCallback } from "react";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import EmployeeTable from "../components/employeetable";
import EmployeeForm from "../components/employeeform";

export default function EmployeesPage({ searchQuery = "" }) {
  const request = useApi();
  const { user } = useAuth();
  const canEdit = user?.role === "Admin" || user?.role === "HR";

  const [employees, setEmployees]       = useState([]);
  const [depts, setDepts]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState("");

  const [search, setSearch]             = useState(searchQuery);
  const [deptFilter, setDeptFilter]     = useState("All");
  const [statusFilter, setStatusFilter] = useState("Active");

  // Sync top-bar search into local state
  useEffect(() => { setSearch(searchQuery); }, [searchQuery]);
  const [editing, setEditing]           = useState(null);
  const [isFormOpen, setIsFormOpen]     = useState(false);
  const [formError, setFormError]       = useState("");

  // Debounced value used for fetching — avoids a DB query per keystroke
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  // Archive confirmation
  const [archiving, setArchiving]       = useState(null); // employee object
  const [exitReason, setExitReason]     = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "All") qs.set("status", statusFilter);
      if (deptFilter !== "All")   qs.set("department", deptFilter);
      if (debouncedSearch) qs.set("search", debouncedSearch);
      qs.set("limit", "100");
      const json = await request(`/api/employees?${qs}`);
      setEmployees(json.data || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [debouncedSearch, deptFilter, statusFilter, request]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    request("/api/departments").then((j) => setDepts(j.data || [])).catch(() => {});
  }, []);

  const handleFormSubmit = async (data) => {
    setFormError("");
    try {
      if (editing) await request(`/api/employees/${editing.id}`, { method: "PUT", body: JSON.stringify(data) });
      else         await request("/api/employees", { method: "POST", body: JSON.stringify(data) });
      setIsFormOpen(false); setEditing(null); load();
    } catch (e) { setFormError(e.message); }
  };

  const handleArchive = async () => {
    if (!exitReason.trim()) return alert("Please enter an exit reason");
    try {
      await request(`/api/employees/${archiving.id}/archive`, {
        method: "PATCH", body: JSON.stringify({ exitReason }),
      });
      setArchiving(null); setExitReason(""); load();
    } catch (e) { alert(e.message); }
  };

  const total      = employees.length;
  const active     = employees.filter((e) => e.status === "Active").length;
  const inactive   = employees.filter((e) => e.status === "Inactive").length;
  const deptCount  = new Set(employees.map((e) => e.department?.name || e.department)).size;

  // Normalise for the existing EmployeeTable
  const normalised = employees.map((e) => ({
    id:          e._id,
    empId:       e.empId,
    name:        e.name,
    designation: e.designation,
    email:       e.email,
    department:  e.department?.name || e.department,
    salary:      e.salaryPaise / 100,
    status:      e.status,
  }));

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        {canEdit && (
          <button className="btn-primary" onClick={() => { setEditing(null); setFormError(""); setIsFormOpen(true); }}>
            Add Employee
          </button>
        )}
      </div>

      <div className="stats-line">
        <strong>{total}</strong> total ·{" "}
        <strong>{active}</strong> active ·{" "}
        <strong>{inactive}</strong> inactive ·{" "}
        <strong>{deptCount}</strong> departments
      </div>

      {isFormOpen && (
        <EmployeeForm
          employee={editing}
          departments={depts}
          onSubmit={handleFormSubmit}
          onCancel={() => { setIsFormOpen(false); setEditing(null); }}
          apiError={formError}
        />
      )}

      {/* Archive confirmation */}
      {archiving && (
        <div className="modal-overlay" onClick={() => setArchiving(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="form-header">
              <h2 className="form-title">Archive {archiving.name}?</h2>
              <button className="form-close" onClick={() => setArchiving(null)}>×</button>
            </div>
            <p style={{ marginBottom: 16, fontSize: 14, color: "var(--color-text-muted)" }}>
              This will mark the employee as Inactive. Their history is preserved.
            </p>
            <div className="form-group">
              <label className="form-label">Exit Reason *</label>
              <input className="form-input" value={exitReason}
                onChange={(e) => setExitReason(e.target.value)}
                placeholder="e.g. Resigned, Contract ended…" />
            </div>
            <div className="form-actions" style={{ marginTop: 16 }}>
              <button className="btn-secondary" onClick={() => setArchiving(null)}>Cancel</button>
              <button className="btn-primary" style={{ background: "var(--color-danger)" }} onClick={handleArchive}>
                Archive
              </button>
            </div>
          </div>
        </div>
      )}

      {loading && <p className="status-message">Loading…</p>}
      {error   && <p className="status-message error">{error}</p>}

      {!loading && (
        <>
          <div className="filters">
            <input type="text" className="filter-input"
              placeholder="Search by name, email or ID…"
              value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="filter-select" value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}>
              <option value="All">All Departments</option>
              {depts.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
            <select className="filter-select" value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <EmployeeTable
            employees={normalised}
            onEdit={(emp) => {
              // Find the full raw employee to populate the form correctly
              const full = employees.find((e) => e._id === emp.id);
              setEditing({
                id: full._id,
                name: full.name, email: full.email,
                phone: full.phone || "",
                department: full.department?._id || full.department,
                designation: full.designation,
                salary: full.salaryPaise / 100,
                status: full.status,
                employmentType: full.employmentType || "Full-time",
                dateOfJoining: full.dateOfJoining ? full.dateOfJoining.slice(0,10) : "",
                address: full.address || "",
              });
              setFormError("");
              setIsFormOpen(true);
            }}
            onDelete={(id) => {
              const emp = employees.find((e) => e._id === id);
              setArchiving({ id: emp._id, name: emp.name });
            }}
          />
        </>
      )}
    </div>
  );
}
