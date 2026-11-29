import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";

export default function AdminDashboard() {
  const { state, addUser, deleteUser, resetAll } = useStorage();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const users = Object.entries(state.users || {});

  const onSubmit = (e) => {
    e.preventDefault();
    if (!username || !password) return alert("Username and password are required");
    addUser(username.trim(), password, "user");
    setUsername(""); setPassword("");
  };

  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">🛡️ Admin panel</h2>
        <p className="alert info">
          All data lives in this browser’s <strong>localStorage</strong> as one JSON blob – no server or database.
        </p>

        <h3>Users</h3>
        {users.length === 0 ? (
          <p>No users yet.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Username</th><th>Role</th><th></th></tr></thead>
            <tbody>
              {users.map(([name, info]) => (
                <tr key={name}>
                  <td data-label="Username">{name}</td>
                  <td data-label="Role">{info.role}</td>
                  <td data-label="">
                    <button className="btn danger small" onClick={() => deleteUser(name)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h3 className="page-title">➕ Add user</h3>
        <form onSubmit={onSubmit}>
          <label htmlFor="new-user">Username</label>
          <input id="new-user" className="input" value={username} onChange={(e) => setUsername(e.target.value)} required />
          <label htmlFor="new-pass">Password</label>
          <input id="new-pass" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <div className="form-actions">
            <button className="btn" type="submit">Add user</button>
          </div>
        </form>
      </section>

      <section className="card">
        <h3 className="page-title">🧹 Danger zone</h3>
        <p>Erases all vehicles, cash-flow entries, reports and users (restores the default admin).</p>
        <button className="btn danger" onClick={resetAll}>Reset All Data</button>
      </section>

      <p style={{ textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </div>
  );
}
