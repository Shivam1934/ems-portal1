import { useCallback, useEffect, useState } from "react";

const API = "/api/employees";

function useEmployees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ── FETCH ALL ──────────────────────────────────────────────
  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(API);
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to fetch");
      // MongoDB uses _id; normalise to id for the UI
      setEmployees(json.data.map(normalise));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  // ── CREATE ─────────────────────────────────────────────────
  const addEmployee = async (employeeData) => {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(employeeData),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to create");
    setEmployees((prev) => [normalise(json.data), ...prev]);
  };

  // ── UPDATE ─────────────────────────────────────────────────
  const updateEmployee = async (id, employeeData) => {
    const res = await fetch(`${API}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(employeeData),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to update");
    setEmployees((prev) =>
      prev.map((e) => (e.id === id ? normalise(json.data) : e))
    );
  };

  // ── DELETE ─────────────────────────────────────────────────
  const deleteEmployee = async (id) => {
    const res = await fetch(`${API}/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to delete");
    setEmployees((prev) => prev.filter((e) => e.id !== id));
  };

  return { employees, loading, error, addEmployee, updateEmployee, deleteEmployee };
}

// MongoDB returns _id; the UI expects id
function normalise(doc) {
  const { _id, __v, ...rest } = doc;
  return { id: _id, ...rest };
}

export default useEmployees;
