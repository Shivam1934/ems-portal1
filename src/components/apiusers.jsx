import { useEffect, useState } from "react";

function ApiUsers() {

  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  useEffect(() => {

    const controller = new AbortController();

    const fetchUsers = async () => {

      try {

        setLoading(true);
        setError("");

        const response = await fetch(
          "https://jsonplaceholder.typicode.com/users",
          {
            signal: controller.signal
          }
        );

        if (!response.ok) {
          throw new Error("Unable to fetch users");
        }

        const data = await response.json();

        setUsers(data);

      } catch (err) {

        if (err.name !== "AbortError") {
          setError(err.message);
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    };

    fetchUsers();

    return () => {
      controller.abort();
    };

  }, []);

  return (
    <section className="api-section">

      <div className="section-heading">
        <div>
          <h2>External API Users</h2>
          <p>Users fetched from JSONPlaceholder API</p>
        </div>
      </div>

      {loading && (
        <p className="loading-message">
          Loading users...
        </p>
      )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {!loading && !error && (

        <div className="api-users-list">

          {users.map((user) => (

            <div className="api-user-card" key={user.id}>

              <div className="api-user-avatar">
                {user.name.charAt(0)}
              </div>

              <div>
                <h4>{user.name}</h4>
                <p>{user.email}</p>
                <small>{user.company.name}</small>
              </div>

            </div>

          ))}

        </div>

      )}

    </section>
  );
}

export default ApiUsers;