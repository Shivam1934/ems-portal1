import { useEffect, useState } from "react";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";

const IST_OFFSET = 5.5 * 60 * 60 * 1000;
function todayIST() {
  return new Date(Date.now() + IST_OFFSET).toISOString().slice(0, 10);
}
function fmtDate(d) {
  if (!d) return "—";
  const dt = new Date(d);
  return `${String(dt.getDate()).padStart(2,"0")}/${String(dt.getMonth()+1).padStart(2,"0")}/${dt.getFullYear()}`;
}
function fmtTime(d) {
  if (!d) return "—";
  const ist = new Date(new Date(d).getTime() + IST_OFFSET);
  return `${String(ist.getUTCHours()).padStart(2,"0")}:${String(ist.getUTCMinutes()).padStart(2,"0")}`;
}
function fmtMins(m) {
  if (!m) return "—";
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

const STATUS_COLORS = {
  Present: "var(--color-success)",
  Late: "#b45309",
  "Half Day": "#7c3aed",
  Absent: "var(--color-danger)",
  "On Leave": "#0369a1",
  Holiday: "var(--color-text-muted)",
  "Weekly Off": "var(--color-text-light)",
};

export default function AttendancePage() {
  const request = useApi();
  const { user } = useAuth();

  const [date, setDate]           = useState(todayIST());
  const [records, setRecords]     = useState([]);
  const [depts, setDepts]         = useState([]);
  const [deptFilter, setDeptFilter] = useState("");
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");

  // Manual edit modal
  const [manualModal, setManualModal] = useState(null); // { employee, existing }
  const [manualForm, setManualForm]   = useState({ status: "Present", checkIn: "", checkOut: "", reason: "" });
  const [manualErr, setManualErr]     = useState("");

  // Leave tab
  const [tab, setTab]           = useState("attendance"); // "attendance" | "leaves"
  const [leaves, setLeaves]     = useState([]);
  const [leavesLoading, setLeavesLoading] = useState(false);

  // Leave apply modal
  const [leaveModal, setLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm]   = useState({ employeeId: "", leaveType: "Casual", fromDate: todayIST(), toDate: todayIST(), isHalfDay: false, reason: "" });
  const [leaveErr, setLeaveErr]     = useState("");

  useEffect(() => { loadDepts(); }, []);
  useEffect(() => { if (tab === "attendance") loadAttendance(); }, [date, deptFilter, tab]);
  useEffect(() => { if (tab === "leaves") loadLeaves(); }, [tab]);

  async function loadDepts() {
    try {
      const json = await request("/api/departments");
      setDepts(json.data || []);
    } catch {}
  }

  async function loadAttendance() {
    setLoading(true); setError("");
    try {
      const qs = new URLSearchParams({ date });
      if (deptFilter) qs.set("department", deptFilter);
      const json = await request(`/api/attendance?${qs}`);
      setRecords(json.data || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function loadLeaves() {
    setLeavesLoading(true);
    try {
      const json = await request("/api/leaves");
      setLeaves(json.data || []);
    } catch {}
    finally { setLeavesLoading(false); }
  }

  async function reviewLeave(id, status) {
    const note = status === "Rejected" ? prompt("Rejection reason (optional):") || "" : "";
    try {
      await request(`/api/leaves/${id}/review`, {
        method: "PATCH",
        body: JSON.stringify({ status, reviewNote: note }),
      });
      loadLeaves();
    } catch (e) { alert(e.message); }
  }

  function openManual(emp, existing) {
    setManualModal({ emp, existing });
    setManualForm({
      status: existing?.status || "Present",
      checkIn: existing?.checkIn ? new Date(new Date(existing.checkIn).getTime() + IST_OFFSET).toISOString().slice(0, 16) : "",
      checkOut: existing?.checkOut ? new Date(new Date(existing.checkOut).getTime() + IST_OFFSET).toISOString().slice(0, 16) : "",
      reason: "",
    });
    setManualErr("");
  }

  async function submitManual(e) {
    e.preventDefault();
    if (!manualForm.reason.trim()) return setManualErr("Reason is required");
    try {
      await request("/api/attendance/manual", {
        method: "PUT",
        body: JSON.stringify({
          employeeId: manualModal.emp._id,
          date,
          status: manualForm.status,
          checkIn: manualForm.checkIn || undefined,
          checkOut: manualForm.checkOut || undefined,
          reason: manualForm.reason,
        }),
      });
      setManualModal(null);
      loadAttendance();
    } catch (e) { setManualErr(e.message); }
  }

  async function submitLeave(e) {
    e.preventDefault();
    if (!leaveForm.employeeId) return setLeaveErr("Select an employee");
    if (!leaveForm.reason.trim()) return setLeaveErr("Reason is required");
    setLeaveErr("");
    try {
      await request("/api/leaves", {
        method: "POST",
        body: JSON.stringify(leaveForm),
      });
      setLeaveModal(false);
      setLeaveForm({ employeeId: "", leaveType: "Casual", fromDate: todayIST(), toDate: todayIST(), isHalfDay: false, reason: "" });
      loadLeaves();
    } catch (e) { setLeaveErr(e.message); }
  }

  const canEdit = user?.role === "Admin" || user?.role === "HR";

  return (
    <div className="dashboard">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        {canEdit && tab === "leaves" && (
          <button className="btn-primary" onClick={() => { setLeaveModal(true); setLeaveErr(""); }}>
            Apply Leave
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="att-tabs">
        <button className={`att-tab ${tab === "attendance" ? "active" : ""}`} onClick={() => setTab("attendance")}>Daily Attendance</button>
        <button className={`att-tab ${tab === "leaves" ? "active" : ""}`} onClick={() => setTab("leaves")}>Leave Requests</button>
      </div>

      {/* ── ATTENDANCE TAB ── */}
      {tab === "attendance" && (
        <>
          <div className="filters" style={{ marginTop: 16 }}>
            <input type="date" className="filter-input" style={{ flex: "none", width: 160 }}
              value={date} onChange={(e) => setDate(e.target.value)} max={todayIST()} />
            <select className="filter-select" value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}>
              <option value="">All Departments</option>
              {depts.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
            <button className="btn-secondary" onClick={loadAttendance}>Refresh</button>
          </div>

          {loading && <p className="status-message">Loading…</p>}
          {error   && <p className="status-message error">{error}</p>}

          {!loading && records.length === 0 && (
            <div className="empty-state"><p>No records found.</p></div>
          )}

          {!loading && records.length > 0 && (
            <>
              {/* Summary bar */}
              <div className="att-summary">
                {["Present","Late","Half Day","Absent","On Leave","Holiday","Weekly Off"].map((s) => {
                  const cnt = records.filter((r) => r.attendance.status === s).length;
                  if (!cnt) return null;
                  return (
                    <span key={s} className="att-summary-item" style={{ color: STATUS_COLORS[s] }}>
                      <strong>{cnt}</strong> {s}
                    </span>
                  );
                })}
              </div>

              <div className="employee-table-container">
                <table className="employee-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Department</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Worked</th>
                      <th>Status</th>
                      {canEdit && <th className="align-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={r.employee._id}>
                        <td>
                          <span className="employee-name">{r.employee.name}</span>
                          <span className="employee-role">{r.employee.empId}</span>
                        </td>
                        <td>{r.employee.department?.name || "—"}</td>
                        <td>{fmtTime(r.attendance.checkIn)}</td>
                        <td>{fmtTime(r.attendance.checkOut)}</td>
                        <td>{fmtMins(r.attendance.workedMinutes)}</td>
                        <td>
                          <span style={{ color: STATUS_COLORS[r.attendance.status], fontWeight: 500 }}>
                            ● {r.attendance.status}
                          </span>
                        </td>
                        {canEdit && (
                          <td>
                            <div className="table-actions">
                              <button className="action-link"
                                onClick={() => openManual(r.employee, r.attendance)}>
                                Edit
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {/* ── LEAVES TAB ── */}
      {tab === "leaves" && (
        <>
          {leavesLoading && <p className="status-message">Loading…</p>}

          {!leavesLoading && leaves.length === 0 && (
            <div className="empty-state"><p>No leave requests.</p></div>
          )}

          {!leavesLoading && leaves.length > 0 && (
            <div className="employee-table-container" style={{ marginTop: 16 }}>
              <table className="employee-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Type</th>
                    <th>From</th>
                    <th>To</th>
                    <th className="align-right">Days</th>
                    <th>Reason</th>
                    <th>Status</th>
                    {canEdit && <th className="align-right">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((l) => (
                    <tr key={l._id}>
                      <td>
                        <span className="employee-name">{l.employee?.name}</span>
                        <span className="employee-role">{l.employee?.empId}</span>
                      </td>
                      <td>{l.leaveType}</td>
                      <td>{fmtDate(l.fromDate)}</td>
                      <td>{fmtDate(l.toDate)}</td>
                      <td className="align-right">{l.isHalfDay ? "0.5" : l.days}</td>
                      <td style={{ maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {l.reason || "—"}
                      </td>
                      <td>
                        <span style={{
                          color: l.status === "Approved" ? "var(--color-success)"
                               : l.status === "Rejected" ? "var(--color-danger)"
                               : "var(--color-text-muted)",
                          fontWeight: 500,
                        }}>
                          {l.status}
                        </span>
                      </td>
                      {canEdit && (
                        <td>
                          {l.status === "Pending" && (
                            <div className="table-actions">
                              <button className="action-link" onClick={() => reviewLeave(l._id, "Approved")}>Approve</button>
                              <button className="action-link danger" onClick={() => reviewLeave(l._id, "Rejected")}>Reject</button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* ── MANUAL EDIT MODAL ── */}
      {manualModal && (
        <div className="modal-overlay" onClick={() => setManualModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="form-header">
              <h2 className="form-title">Manual Entry — {manualModal.emp.name}</h2>
              <button className="form-close" onClick={() => setManualModal(null)}>×</button>
            </div>
            <form onSubmit={submitManual} noValidate>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={manualForm.status}
                    onChange={(e) => setManualForm((p) => ({ ...p, status: e.target.value }))}>
                    {["Present","Late","Half Day","Absent","On Leave"].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <input className="form-input" value={manualForm.reason}
                    onChange={(e) => setManualForm((p) => ({ ...p, reason: e.target.value }))}
                    placeholder="Why is this being corrected?" />
                </div>
                <div className="form-group">
                  <label className="form-label">Check In (IST)</label>
                  <input type="datetime-local" className="form-input" value={manualForm.checkIn}
                    onChange={(e) => setManualForm((p) => ({ ...p, checkIn: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Check Out (IST)</label>
                  <input type="datetime-local" className="form-input" value={manualForm.checkOut}
                    onChange={(e) => setManualForm((p) => ({ ...p, checkOut: e.target.value }))} />
                </div>
              </div>
              {manualErr && <p className="form-error">{manualErr}</p>}
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setManualModal(null)}>Cancel</button>
                <button type="submit" className="btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── APPLY LEAVE MODAL ── */}
      {leaveModal && (
        <div className="modal-overlay" onClick={() => setLeaveModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="form-header">
              <h2 className="form-title">Apply Leave</h2>
              <button className="form-close" onClick={() => setLeaveModal(false)}>×</button>
            </div>
            <form onSubmit={submitLeave} noValidate>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Employee *</label>
                  <select className="form-select" value={leaveForm.employeeId}
                    onChange={(e) => setLeaveForm((p) => ({ ...p, employeeId: e.target.value }))}>
                    <option value="">Select…</option>
                    {records.map((r) => (
                      <option key={r.employee._id} value={r.employee._id}>
                        {r.employee.name} ({r.employee.empId})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Leave Type</label>
                  <select className="form-select" value={leaveForm.leaveType}
                    onChange={(e) => setLeaveForm((p) => ({ ...p, leaveType: e.target.value }))}>
                    {["Casual","Sick","Earned","Unpaid"].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">From Date</label>
                  <input type="date" className="form-input" value={leaveForm.fromDate}
                    onChange={(e) => setLeaveForm((p) => ({ ...p, fromDate: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">To Date</label>
                  <input type="date" className="form-input" value={leaveForm.toDate}
                    onChange={(e) => setLeaveForm((p) => ({ ...p, toDate: e.target.value }))} />
                </div>
                <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                  <label className="form-label">Reason</label>
                  <input className="form-input" value={leaveForm.reason}
                    onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))}
                    placeholder="Reason for leave" />
                </div>
              </div>
              {leaveErr && <p className="form-error">{leaveErr}</p>}
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setLeaveModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
