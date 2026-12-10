import { useState } from "react";
import EmployeeTable from "../components/employeetable";
import EmployeeForm from "../components/employeeform";
import useEmployees from "../hooks/useemployee";

function Dashboard() {
  const { employees, loading, error, addEmployee, updateEmployee, deleteEmployee } =
    useEmployees();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formError, setFormError] = useState(null);

  const totalEmployees = employees.length;
  const activeEmployees = employees.filter((e) => e.status === "Active").length;
  const inactiveEmployees = employees.filter((e) => e.status === "Inactive").length;
  const departments = new Set(employees.map((e) => e.department)).size;

  const filteredEmployees = employees.filter((employee) => {
    const search = searchTerm.toLowerCase();
    const matchesSearch =
      employee.name.toLowerCase().includes(search) ||
      employee.email.toLowerCase().includes(search);
    const matchesDepartment =
      selectedDepartment === "All" || employee.department === selectedDepartment;
    return matchesSearch && matchesDepartment;
  });

  const handleEdit = (employee) => {
    setEditingEmployee(employee);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (employeeData) => {
    setFormError(null);
    try {
      if (editingEmployee) {
        await updateEmployee(editingEmployee.id, employeeData);
      } else {
        await addEmployee(employeeData);
      }
      setEditingEmployee(null);
      setIsFormOpen(false);
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleFormCancel = () => {
    setEditingEmployee(null);
    setFormError(null);
    setIsFormOpen(false);
  };

  const handleDelete = async (id) => {
    try {
      await deleteEmployee(id);
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  return (
    <div className="dashboard">
      {/* Page header */}
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setEditingEmployee(null);
            setFormError(null);
            setIsFormOpen(true);
          }}
        >
          Add Employee
        </button>
      </div>

      {/* Stats line */}
      <div className="stats-line">
        <strong>{totalEmployees}</strong> total ·{" "}
        <strong>{activeEmployees}</strong> active ·{" "}
        <strong>{inactiveEmployees}</strong> inactive ·{" "}
        <strong>{departments}</strong> departments
      </div>

      {/* Add/Edit form */}
      {isFormOpen && (
        <EmployeeForm
          employee={editingEmployee}
          onSubmit={handleFormSubmit}
          onCancel={handleFormCancel}
          apiError={formError}
        />
      )}

      {/* Loading / error states */}
      {loading && <p className="status-message">Loading employees…</p>}
      {error && <p className="status-message error">Error: {error}</p>}

      {/* Filters */}
      {!loading && (
        <>
          <div className="filters">
            <input
              type="text"
              className="filter-input"
              placeholder="Search by name or email…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              className="filter-select"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
            >
              <option value="All">All Departments</option>
              <option value="Development">Development</option>
              <option value="Design">Design</option>
              <option value="HR">HR</option>
              <option value="Marketing">Marketing</option>
              <option value="Finance">Finance</option>
            </select>
          </div>

          <EmployeeTable
            employees={filteredEmployees}
            onEdit={handleEdit}
            onDelete={handleDelete}
            totalCount={totalEmployees}
            filteredCount={filteredEmployees.length}
          />
        </>
      )}
    </div>
  );
}

export default Dashboard;
