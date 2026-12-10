import { useEffect, useState } from "react";
import { useApi } from "../hooks/useApi";

function fmt(n) { return typeof n === "number" ? n.toLocaleString("en-IN") : "—"; }

export default function ReportsPage() {
  const request = useApi();
  const now = new Date();
  const [tab, setTab]     = useState("headcount");
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [depts, setDepts] = useState([]);
  const [deptFilter, setDeptFilter] = useState("");
  const [data, setData]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  useEffect(() => {
    request("/api/departments").then((j) => setDepts(j.data || [])).catch(() => {});
  }, []);

  useEffect(() => { load(); }, [tab, year, month, deptFilter]);

  async function load() {
    setLoading(true); setError(""); setData(null);
    try {
      let url = "";
      if (tab === "headcount")   url = "/api/reports/headcount";
      if (tab === "attendance")  url = `/api/reports/attendance-monthly?year=${year}&month=${month}${deptFilter ? `&department=${deptFilter}` : ""}`;
      if (tab === "payroll")     url = `/api/reports/payroll?year=${year}&month=${month}${deptFilter ? `&department=${deptFilter}` : ""}`;
      if (tab === "joiners")     url = `/api/reports/joiners-exits?from=${year}-${String(month).padStart(2,"0")}-01&to=${year}-${String(month).padStart(2,"0")}-${new Date(year, month, 0).getDate()}`;
      setData(await request(url));
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  function downloadCSV(rows, filename) {
    if (!rows?.length) return;
    const keys = Object.keys(rows[0]);
    const csv = [keys.join(","), ...rows.map((r) => keys.map((k) => `"${r[k] ?? ""}"`).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = filename;
    a.click();
  }

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
      </div>

      <div className="att-tabs">
        {[["headcount","Headcount"],["attendance","Monthly Attendance"],["payroll","Payroll"],["joiners","Joiners & Exits"]].map(([key, label]) => (
          <button key={key} className={`att-tab ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {/* Filters */}
      {tab !== "headcount" && (
        <div className="filters" style={{ marginTop: 16 }}>
          <select className="filter-select" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {months.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
          </select>
          <select className="filter-select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[2023,2024,2025].map((y) => <option key={y}>{y}</option>)}
          </select>
          {tab !== "joiners" && (
            <select className="filter-select" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
              <option value="">All Departments</option>
              {depts.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          )}
        </div>
      )}

      {loading && <p className="status-message">Generating report…</p>}
      {error   && <p className="status-message error">{error}</p>}

      {/* ── HEADCOUNT ── */}
      {!loading && tab === "headcount" && data?.data && (
        <div className="employee-table-container" style={{ marginTop: 16 }}>
          <table className="employee-table">
            <thead><tr><th>Department</th><th>Status</th><th>Employment Type</th><th className="align-right">Count</th></tr></thead>
            <tbody>
              {data.data.map((r, i) => (
                <tr key={i}>
                  <td>{r.department}</td>
                  <td><span style={{ color: r.status === "Active" ? "var(--color-success)" : "var(--color-text-muted)", fontWeight:500 }}>● {r.status}</span></td>
                  <td>{r.employmentType}</td>
                  <td className="align-right">{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── MONTHLY ATTENDANCE ── */}
      {!loading && tab === "attendance" && data?.data && (
        <>
          <p className="stats-line" style={{ marginTop: 16 }}>
            Working days: <strong>{data.workingDays}</strong> · {data.from} to {data.to}
            <button className="action-link" style={{ marginLeft: 16 }}
              onClick={() => downloadCSV(data.data, `attendance_${year}_${month}.csv`)}>
              ↓ CSV
            </button>
          </p>
          <div className="employee-table-container">
            <table className="employee-table">
              <thead>
                <tr>
                  <th>ID</th><th>Name</th><th>Department</th>
                  <th className="align-right">Days</th>
                  <th className="align-right">Present</th>
                  <th className="align-right">Late</th>
                  <th className="align-right">Half Day</th>
                  <th className="align-right">Leave</th>
                  <th className="align-right">Absent</th>
                  <th className="align-right">%</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((r) => (
                  <tr key={r.empId}>
                    <td className="employee-id">{r.empId}</td>
                    <td>{r.name}</td>
                    <td>{r.department}</td>
                    <td className="align-right">{r.workingDays}</td>
                    <td className="align-right">{r.present}</td>
                    <td className="align-right">{r.late}</td>
                    <td className="align-right">{r.halfDay}</td>
                    <td className="align-right">{r.leave}</td>
                    <td className="align-right" style={{ color: r.absent > 0 ? "var(--color-danger)" : undefined }}>{r.absent}</td>
                    <td className="align-right"><strong>{r.attendancePct}%</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ── PAYROLL ── */}
      {!loading && tab === "payroll" && data?.data && (
        <>
          <p className="stats-line" style={{ marginTop: 16 }}>
            Working days: <strong>{data.workingDays}</strong> ·
            Grand total net: <strong>₹{fmt(data.grandTotal)}</strong>
            <button className="action-link" style={{ marginLeft: 16 }}
              onClick={() => downloadCSV(data.data, `payroll_${year}_${month}.csv`)}>
              ↓ CSV
            </button>
          </p>
          <p className="dash-mini-title" style={{ marginBottom: 8 }}>
            Formula: Net = Gross − (Gross ÷ Working Days × Unpaid Absent Days)
          </p>
          <div className="employee-table-container">
            <table className="employee-table">
              <thead>
                <tr>
                  <th>ID</th><th>Name</th><th>Department</th>
                  <th className="align-right">Gross (₹)</th>
                  <th className="align-right">Per Day (₹)</th>
                  <th className="align-right">Unpaid Absent</th>
                  <th className="align-right">Deduction (₹)</th>
                  <th className="align-right">Net (₹)</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((r) => (
                  <tr key={r.empId}>
                    <td className="employee-id">{r.empId}</td>
                    <td>{r.name}</td>
                    <td>{r.department}</td>
                    <td className="align-right">{fmt(r.gross)}</td>
                    <td className="align-right">{fmt(r.perDay)}</td>
                    <td className="align-right" style={{ color: r.unpaidAbsent > 0 ? "var(--color-danger)" : undefined }}>{r.unpaidAbsent}</td>
                    <td className="align-right" style={{ color: r.deduction > 0 ? "var(--color-danger)" : undefined }}>{fmt(r.deduction)}</td>
                    <td className="align-right"><strong>{fmt(r.net)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ── JOINERS & EXITS ── */}
      {!loading && tab === "joiners" && data && (
        <div style={{ marginTop: 16 }}>
          <div className="dash-section-title">New Joiners ({data.joiners?.length})</div>
          {data.joiners?.length > 0 ? (
            <div className="employee-table-container" style={{ marginBottom: 24 }}>
              <table className="employee-table">
                <thead><tr><th>ID</th><th>Name</th><th>Department</th><th>Designation</th><th>Joined</th></tr></thead>
                <tbody>
                  {data.joiners.map((e) => (
                    <tr key={e._id}>
                      <td className="employee-id">{e.empId}</td>
                      <td>{e.name}</td>
                      <td>{e.department?.name}</td>
                      <td>{e.designation}</td>
                      <td>{fmtD(e.dateOfJoining)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="status-message">No joiners this period.</p>}

          <div className="dash-section-title">Exits ({data.exits?.length})</div>
          {data.exits?.length > 0 ? (
            <div className="employee-table-container">
              <table className="employee-table">
                <thead><tr><th>ID</th><th>Name</th><th>Department</th><th>Exit Date</th><th>Reason</th></tr></thead>
                <tbody>
                  {data.exits.map((e) => (
                    <tr key={e._id}>
                      <td className="employee-id">{e.empId}</td>
                      <td>{e.name}</td>
                      <td>{e.department?.name}</td>
                      <td>{fmtD(e.exitDate)}</td>
                      <td>{e.exitReason || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="status-message">No exits this period.</p>}
        </div>
      )}
    </div>
  );
}

function fmtD(d) {
  if (!d) return "—";
  const dt = new Date(d);
  return `${String(dt.getDate()).padStart(2,"0")}/${String(dt.getMonth()+1).padStart(2,"0")}/${dt.getFullYear()}`;
}
