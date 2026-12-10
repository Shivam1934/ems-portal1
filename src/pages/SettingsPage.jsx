import { useEffect, useState } from "react";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";

export default function SettingsPage() {
  const request = useApi();
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const [tab, setTab] = useState("company");

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>
      <div className="att-tabs">
        <button className={`att-tab ${tab==="company"?"active":""}`} onClick={()=>setTab("company")}>Company & Work</button>
        <button className={`att-tab ${tab==="holidays"?"active":""}`} onClick={()=>setTab("holidays")}>Holidays</button>
        {isAdmin && <button className={`att-tab ${tab==="users"?"active":""}`} onClick={()=>setTab("users")}>Users</button>}
      </div>
      {tab === "company"  && <CompanySettings isAdmin={isAdmin} request={request} />}
      {tab === "holidays" && <HolidaySettings request={request} />}
      {tab === "users"    && isAdmin && <UserSettings request={request} />}
    </div>
  );
}

/* ── Company & Work Settings ── */
function CompanySettings({ isAdmin, request }) {
  const [form, setForm]       = useState(null);
  const [saved, setSaved]     = useState(false);
  const [error, setError]     = useState("");

  useEffect(() => {
    request("/api/settings").then((j) => setForm(j.data)).catch((e) => setError(e.message));
  }, []);

  const save = async (e) => {
    e.preventDefault(); setError(""); setSaved(false);
    try { await request("/api/settings", { method: "PUT", body: JSON.stringify(form) }); setSaved(true); }
    catch (e) { setError(e.message); }
  };

  if (!form) return <p className="status-message">Loading…</p>;

  const f = (k) => ({ value: form[k] ?? "", onChange: (e) => setForm((p) => ({ ...p, [k]: e.target.value })) });

  return (
    <form onSubmit={save} style={{ maxWidth: 640, marginTop: 24 }}>
      <fieldset disabled={!isAdmin} style={{ border: "none", padding: 0 }}>
        <Section title="Company Profile">
          <Field label="Company Name">
            <input className="form-input" {...f("companyName")} />
          </Field>
          <Field label="Address">
            <input className="form-input" {...f("companyAddress")} />
          </Field>
        </Section>
        <Section title="Working Hours">
          <Field label="Work Start Time (IST)">
            <input type="time" className="form-input" {...f("workStartTime")} />
          </Field>
          <Field label="Work End Time (IST)">
            <input type="time" className="form-input" {...f("workEndTime")} />
          </Field>
          <Field label="Grace Period (minutes)">
            <input type="number" className="form-input" min={0} {...f("graceMinutes")} />
          </Field>
          <Field label="Full Day (minutes)">
            <input type="number" className="form-input" min={1} {...f("fullDayMinutes")} />
          </Field>
          <Field label="Half Day (minutes)">
            <input type="number" className="form-input" min={1} {...f("halfDayMinutes")} />
          </Field>
        </Section>
        <Section title="Leave Quota (days / year)">
          {["Casual","Sick","Earned"].map((t) => (
            <Field key={t} label={`${t} Leave`}>
              <input type="number" className="form-input" min={0}
                value={form.leaveQuota?.[t] ?? ""}
                onChange={(e) => setForm((p) => ({ ...p, leaveQuota: { ...p.leaveQuota, [t]: Number(e.target.value) } }))} />
            </Field>
          ))}
        </Section>
      </fieldset>
      {error  && <p className="form-error" style={{ marginTop: 8 }}>{error}</p>}
      {saved  && <p style={{ color: "var(--color-success)", fontSize: 13, marginTop: 8 }}>Saved.</p>}
      {isAdmin && (
        <div className="form-actions" style={{ marginTop: 24, borderTop: "1px solid var(--color-border)", paddingTop: 16 }}>
          <button type="submit" className="btn-primary">Save Settings</button>
        </div>
      )}
    </form>
  );
}

/* ── Holiday Settings ── */
function HolidaySettings({ request }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear]       = useState(thisYear);
  const [holidays, setHolidays] = useState([]);
  const [form, setForm]       = useState({ date: "", name: "" });
  const [error, setError]     = useState("");

  const load = async () => {
    try { const j = await request(`/api/settings/holidays?year=${year}`); setHolidays(j.data); }
    catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, [year]);

  const add = async (e) => {
    e.preventDefault(); setError("");
    if (!form.date || !form.name) return setError("Date and name required");
    try { await request("/api/settings/holidays", { method: "POST", body: JSON.stringify(form) }); setForm({ date: "", name: "" }); load(); }
    catch (e) { setError(e.message); }
  };
  const del = async (id) => {
    if (!confirm("Delete holiday?")) return;
    await request(`/api/settings/holidays/${id}`, { method: "DELETE" }); load();
  };

  return (
    <div style={{ maxWidth: 560, marginTop: 24 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <select className="filter-select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {[2024, 2025, 2026].map((y) => <option key={y}>{y}</option>)}
        </select>
      </div>
      <form onSubmit={add} style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <input type="date" className="form-input" value={form.date}
          onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
        <input className="form-input" placeholder="Holiday name" value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} style={{ flex: 1 }} />
        <button type="submit" className="btn-primary">Add</button>
      </form>
      {error && <p className="form-error">{error}</p>}
      {holidays.length === 0 && <p className="status-message">No holidays for {year}.</p>}
      {holidays.map((h) => (
        <div key={h._id} className="dash-mini-row" style={{ padding: "10px 0", borderBottom: "1px solid var(--color-border)" }}>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>{fmtD(h.date)}</span>
          <span style={{ flex: 1, paddingLeft: 16 }}>{h.name}</span>
          <button className="action-link danger" onClick={() => del(h._id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

/* ── User Management ── */
function UserSettings({ request }) {
  const [users, setUsers]     = useState([]);
  const [form, setForm]       = useState({ name: "", email: "", password: "", role: "HR" });
  const [error, setError]     = useState("");

  const load = async () => {
    try { const j = await request("/api/settings/users"); setUsers(j.data); } catch {}
  };
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault(); setError("");
    if (!form.name || !form.email || !form.password) return setError("All fields required");
    try { await request("/api/settings/users", { method: "POST", body: JSON.stringify(form) }); setForm({ name:"",email:"",password:"",role:"HR" }); load(); }
    catch (e) { setError(e.message); }
  };

  const toggleActive = async (u) => {
    await request(`/api/settings/users/${u._id}`, { method: "PUT", body: JSON.stringify({ isActive: !u.isActive }) });
    load();
  };

  return (
    <div style={{ maxWidth: 640, marginTop: 24 }}>
      <div className="dash-section-title" style={{ marginBottom: 12 }}>Create User</div>
      <form onSubmit={create} noValidate>
        <div className="form-grid" style={{ marginBottom: 12 }}>
          <div className="form-group">
            <label className="form-label">Name</label>
            <input className="form-input" value={form.name} onChange={(e)=>setForm(p=>({...p,name:e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" value={form.email} onChange={(e)=>setForm(p=>({...p,email:e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" className="form-input" value={form.password} onChange={(e)=>setForm(p=>({...p,password:e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-select" value={form.role} onChange={(e)=>setForm(p=>({...p,role:e.target.value}))}>
              {["Admin","HR","Manager","Employee"].map((r)=><option key={r}>{r}</option>)}
            </select>
          </div>
        </div>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn-primary">Create User</button>
      </form>

      <div className="dash-section-title" style={{ marginTop: 32, marginBottom: 12 }}>All Users</div>
      <div className="employee-table-container">
        <table className="employee-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th className="align-right">Actions</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td>
                <td style={{ color: "var(--color-text-muted)" }}>{u.email}</td>
                <td>{u.role}</td>
                <td><span style={{ color: u.isActive ? "var(--color-success)" : "var(--color-text-muted)", fontWeight:500 }}>● {u.isActive ? "Active" : "Disabled"}</span></td>
                <td>
                  <div className="table-actions">
                    <button className="action-link" onClick={() => toggleActive(u)}>
                      {u.isActive ? "Disable" : "Enable"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div className="dash-section-title" style={{ marginBottom: 12 }}>{title}</div>
      <div className="form-grid">{children}</div>
    </div>
  );
}
function Field({ label, children }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {children}
    </div>
  );
}

function fmtD(d) {
  if (!d) return "";
  const [y,m,day] = d.split("-");
  return `${day}/${m}/${y}`;
}
