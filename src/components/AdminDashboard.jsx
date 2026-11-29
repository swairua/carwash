import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import { buildShareUrl } from "../utils/syncLink";

export default function AdminDashboard() {
  const { state, addUser, deleteUser, resetAll, importState } = useStorage();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const users = Object.entries(state.users || {});
  const shareUrl = buildShareUrl(state);

  const onSubmit = (e) => {
    e.preventDefault();
    if (!username || !password) return alert("Username and password are required");
    addUser(username.trim(), password, "user");
    setUsername(""); setPassword("");
    setStatus(`User ${username.trim()} added.`);
  };

  const copySyncLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus("Sync link copied. Open it in another browser to load this data.");
    } catch {
      setStatus("Copy failed – select the link below and copy it manually.");
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "carwash-demo.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatus("Downloaded carwash-demo.json – keep this file to restore your data.");
  };

  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (importState(parsed)) {
          setStatus(`Imported ${Object.keys(parsed.vehicles || {}).length} vehicles and ${(parsed.cashflow?.transactions || []).length} transactions.`);
        } else {
          setStatus("That file could not be imported.");
        }
      } catch {
        setStatus("Invalid JSON file.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">🛡️ Admin panel</h2>
        <p className="alert info">
          Move this demo between browsers with a sync link, or back it up as a JSON file below.
        </p>
        {status && <p className="alert success">{status}</p>}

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
        <h3 className="page-title">🔗 Cross-browser sync link</h3>
        <p>The link below contains a compressed copy of all demo data. Open it in another browser or device to load the same data automatically.</p>
        <div className="form-actions">
          <button className="btn" onClick={copySyncLink}>📋 Copy Sync Link</button>
        </div>
        <textarea className="textarea" readOnly value={shareUrl} onFocus={(e) => e.target.select()} rows={3} />
        <p style={{ color: "var(--muted)", fontSize: ".85rem" }}>
          Large photos can make the link long. If it does not work, use the JSON backup below.
        </p>
      </section>

      <section className="card">
        <h3 className="page-title">💾 Backup & restore JSON</h3>
        <div className="form-actions">
          <button className="btn" onClick={exportJson}>⬇️ Download JSON</button>
          <label className="btn secondary" style={{ margin: 0 }}>
            ⬆️ Import JSON
            <input type="file" accept="application/json,.json" onChange={importJson} style={{ display: "none" }} />
          </label>
        </div>
        <p style={{ color: "var(--muted)", fontSize: ".85rem" }}>
          Download creates <code>carwash-demo.json</code>. Import replaces the current browser data with that file.
        </p>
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
