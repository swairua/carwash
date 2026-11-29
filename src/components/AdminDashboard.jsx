import React from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";

export default function AdminDashboard() {
  const { state, resetAll } = useStorage();
  const users = Object.entries(state.users || {}).map(([username, info]) => ({
    username,
    role: info.role,
  }));

  return (
    <section className="container">
      <h2>Admin panel 🛡️</h2>
      <p className="alert info">
        This demo stores all data in your browser’s localStorage. No database is used.
      </p>

      <h3>Stored users</h3>
      {users.length === 0 ? (
        <p>No users yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr><th>Username</th><th>Role</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.username}>
                <td data-label="Username">{u.username}</td>
                <td data-label="Role">{u.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <button className="btn block" style={{ marginTop: "1rem", background: "#ff6b6b", borderColor: "#ff6b6b" }} onClick={resetAll}>
        Reset All Data
      </button>

      <p style={{ marginTop: "1rem" }}>
        <Link to="/dashboard" style={{ color: "#006d77" }}>&larr; Back to Dashboard</Link>
      </p>
    </section>
  );
}
