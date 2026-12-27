import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../utils/api";
import { getSessionToken } from "../utils/storage";
import { useModules } from "../contexts/ModuleContext";
import { MODULE_LABELS } from "../utils/modules";
import Pagination from "./Pagination";

export default function Tenants() {
  const [tenants, setTenants] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [form, setForm] = useState({ name: "", slug: "", activeModule: "carwash", adminUsername: "", adminPassword: "" });
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { activeTenantId, setActiveTenantId } = useModules();
  const token = getSessionToken();

  const load = useCallback(async (p = 1, l = pageSize) => {
    try {
      const d = await apiFetch('/api/tenants.php', { token });
      const all = d.tenants || [];
      setTenants(all.slice((p - 1) * l, p * l));
      setPage(p);
    } catch (e) { setError(e.message || "Could not load tenants"); }
  }, [token, pageSize]);

  useEffect(() => { load(1, pageSize); }, [load, pageSize]);

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setStatus(""); setBusy(true);
    try {
      const d = await apiFetch('/api/tenants.php', { method: 'POST', token, body: form });
      setStatus(`Tenant "${form.name}" registered (${MODULE_LABELS[form.activeModule]}). Admin login: ${form.adminUsername}`);
      setForm({ name: "", slug: "", activeModule: "carwash", adminUsername: "", adminPassword: "" });
      load(1, pageSize);
    } catch (err) { setError(err.message || "Registration failed"); }
    finally { setBusy(false); }
  };

  const update = async (id, patch) => {
    setError(""); setStatus("");
    try {
      await apiFetch('/api/tenants.php', { method: 'PUT', token, body: { id, ...patch } });
      setStatus("Tenant updated.");
      load(page, pageSize);
      window.dispatchEvent(new Event("carwash:auth-changed"));
    } catch (err) { setError(err.message || "Update failed"); }
  };

  const [total, setTotal] = useState(0);
  useEffect(() => { apiFetch('/api/tenants.php', { token }).then((d) => setTotal((d.tenants || []).length)).catch(() => {}); }, [token, status]);
  const allPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">🏢 Tenants / Module Assignment</h2>
        <p className="alert info">Register a tenant and assign one module (Car Wash or Carpet Cleaning) or both. Each tenant has isolated data and its own admin/user accounts.</p>
        {status && <p className="alert success">{status}</p>}
        {error && <p className="alert error">{error}</p>}

        <form onSubmit={submit}>
          <label htmlFor="t-name">Business / Tenant Name</label>
          <input id="t-name" className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") }))} required />
          <label htmlFor="t-slug">Slug (URL-safe identifier)</label>
          <input id="t-slug" className="input" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} required />
          <label htmlFor="t-module">Module</label>
          <select id="t-module" className="input" value={form.activeModule} onChange={(e) => setForm((f) => ({ ...f, activeModule: e.target.value }))}>
            <option value="carwash">Car Wash</option>
            <option value="carpet">Carpet Cleaning</option>
            <option value="both">Both</option>
          </select>
          <label htmlFor="t-admin">Tenant Admin Username</label>
          <input id="t-admin" className="input" value={form.adminUsername} onChange={(e) => setForm((f) => ({ ...f, adminUsername: e.target.value }))} required />
          <label htmlFor="t-pass">Tenant Admin Password</label>
          <input id="t-pass" className="input" type="password" value={form.adminPassword} onChange={(e) => setForm((f) => ({ ...f, adminPassword: e.target.value }))} required />
          <div className="form-actions"><button className="btn" type="submit" disabled={busy}>{busy ? "Registering..." : "Register Tenant"}</button></div>
        </form>
      </section>

      <section className="card">
        <h3 className="page-title">Registered Tenants</h3>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead><tr><th>ID</th><th>Name / Slug</th><th>Module</th><th>Status</th><th>Users</th><th>Actions</th></tr></thead>
            <tbody>
              {tenants.map((t) => (
                <tr key={t.id}>
                  <td data-label="ID">{t.id}</td>
                  <td data-label="Name"><strong>{t.name}</strong><br /><small>{t.slug}</small></td>
                  <td data-label="Module">
                    <select className="input" value={t.activeModule} onChange={(e) => update(t.id, { activeModule: e.target.value })}>
                      <option value="carwash">Car Wash</option>
                      <option value="carpet">Carpet Cleaning</option>
                      <option value="both">Both</option>
                    </select>
                  </td>
                  <td data-label="Status"><span className="badge">{t.status}</span></td>
                  <td data-label="Users">{t.userCount}</td>
                  <td data-label="Actions">
                    <button className={`btn small ${activeTenantId === t.id ? "" : "secondary"}`} onClick={() => setActiveTenantId(t.id)}>
                      {activeTenantId === t.id ? "✓ Viewing" : "View data"}
                    </button>{" "}
                    <button className="btn small secondary" onClick={() => update(t.id, { status: t.status === "active" ? "suspended" : "active" })}>
                      {t.status === "active" ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={allPages} onPageChange={(p) => load(p, pageSize)} pageSize={pageSize} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} totalItems={total} />
      </section>
      <p style={{ textAlign: "right" }}><Link to="/admin">Back to Admin</Link></p>
    </div>
  );
}
