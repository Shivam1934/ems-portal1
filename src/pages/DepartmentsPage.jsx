import { useEffect, useState } from "react";
import { useFetch, useApi } from "../hooks/useApi";

export default function DepartmentsPage() {
  const { data, loading, error, refresh } = useFetch("/api/departments");
  const request = useApi();
  useEffect(() => { refresh(); }, [refresh]);

  const [form, setForm]       = useState({ name: "", description: "" });
  const [editing, setEditing] = useState(null);
  const [formErr, setFormErr] = useState("");
  const [open, setOpen]       = useState(false);

  const depts = data?.data || [];

  const openAdd = () => { setForm({ name: "", description: "" }); setEditing(null); setFormErr(""); setOpen(true); };
  const openEdit = (d) => { setForm({ name: d.name, description: d.description }); setEditing(d._id); setFormErr(""); setOpen(true); };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setFormErr("Name is required");
    setFormErr("");
    try {
      if (editing) await request(`/api/departments/${editing}`, { method: "PUT", body: JSON.stringify(form) });
      else await request("/api/departments", { method: "POST", body: JSON.stringify(form) });
      setOpen(false); refresh();
    } catch (err) { setFormErr(err.message); }
  };

  const del = async (id, name) => {
    if (!confirm(`Delete department "${name}"?`)) return;
    try { await request(`/api/departments/${id}`, { method: "DELETE" }); refresh(); }
    catch (err) { alert(err.message); }
  };

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1 className="page-title">Departments</h1>
        <button className="btn-primary" onClick={openAdd}>Add Department</button>
      </div>

      {loading && <p className="status-message">Loading…</p>}
      {error   && <p className="status-message error">{error}</p>}

      {open && (
        <div className="form-container" style={{ marginBottom: 24 }}>
          <div className="form-header">
            <h2 className="form-title">{editing ? "Edit Department" : "Add Department"}</h2>
            <button className="form-close" onClick={() => setOpen(false)}>×</button>
          </div>
          <form onSubmit={submit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Product" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="Optional" />
              </div>
            </div>
            {formErr && <p className="form-error">{formErr}</p>}
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}

      {!loading && depts.length === 0 && <div className="empty-state"><p>No departments yet.</p></div>}

      {depts.length > 0 && (
        <div className="employee-table-container">
          <table className="employee-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Head</th>
                <th className="align-right">Total</th>
                <th className="align-right">Active</th>
                <th className="align-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {depts.map((d) => (
                <tr key={d._id}>
                  <td><span className="employee-name">{d.name}</span></td>
                  <td>{d.description || <span style={{ color: "var(--color-text-light)" }}>—</span>}</td>
                  <td>{d.head ? `${d.head.name} (${d.head.empId})` : <span style={{ color: "var(--color-text-light)" }}>Not set</span>}</td>
                  <td className="align-right">{d.totalEmployees}</td>
                  <td className="align-right">{d.activeEmployees}</td>
                  <td>
                    <div className="table-actions">
                      <button className="action-link" onClick={() => openEdit(d)}>Edit</button>
                      <button className="action-link danger" onClick={() => del(d._id, d.name)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
