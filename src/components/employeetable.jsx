function EmployeeTable({ employees, onEdit, onDelete, filteredCount, totalCount }) {
  if (employees.length === 0) {
    return (
      <div className="empty-state">
        <p>No employees found.</p>
      </div>
    );
  }

  return (
    <div className="employee-table-container">
      <table className="employee-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Department</th>
            <th className="align-right">Salary</th>
            <th>ID</th>
            <th>Status</th>
            <th className="align-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td>
                <span className="employee-name">{employee.name}</span>
                <span className="employee-role">{employee.designation}</span>
              </td>
              <td>
                <span className="employee-email" title={employee.email}>
                  {employee.email}
                </span>
              </td>
              <td>{employee.department}</td>
              <td className="align-right">
                ₹{employee.salary.toLocaleString("en-IN")}
              </td>
              <td>
                <span className="employee-id" title={employee.id}>
                  {employee.id.length > 20 
                    ? `${employee.id.slice(0, 20)}…` 
                    : employee.id}
                </span>
              </td>
              <td>
                <span
                  className={
                    employee.status === "Active"
                      ? "status-active"
                      : "status-inactive"
                  }
                >
                  {employee.status}
                </span>
              </td>
              <td>
                <div className="table-actions">
                  <button
                    type="button"
                    className="action-link"
                    onClick={() => onEdit(employee)}
                    aria-label={`Edit ${employee.name}`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="action-link danger"
                    onClick={() => onDelete(employee.id)}
                    aria-label={`Delete ${employee.name}`}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default EmployeeTable;
