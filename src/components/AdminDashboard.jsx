import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import { useAuth } from "../contexts/AuthContext";
import { useModules } from "../contexts/ModuleContext";
import { ACTIVE_MODULES, MODULE_LABELS } from "../utils/modules";
import Pagination from "./Pagination";
import WhatsAppSettings from "./WhatsAppSettings";
import { apiFetch, hasApi } from "../utils/api";
import { getSessionToken } from "../utils/storage";
import {
  PERMISSIONS,
  ROLE_OPTIONS,
  hasPermission,
  isSuperAdminRole,
  normalizeAccessControl,
  normalizeRole,
  permissionsForRole,
  roleLabel,
} from "../utils/access";

const MODULES = [
  { label: "Dashboard", permission: PERMISSIONS.DASHBOARD_VIEW },
  { label: "Wash Entry", permission: PERMISSIONS.WASH_USE },
  { label: "Vehicles (view)", permission: PERMISSIONS.VEHICLES_VIEW },
  { label: "Vehicles (manage)", permission: PERMISSIONS.VEHICLES_MANAGE },
  { label: "Cash Flow (view)", permission: PERMISSIONS.CASHFLOW_VIEW },
  { label: "Cash Flow (manage)", permission: PERMISSIONS.CASHFLOW_MANAGE },
  { label: "Reports (view)", permission: PERMISSIONS.REPORTS_VIEW },
  { label: "Reports (manage)", permission: PERMISSIONS.REPORTS_MANAGE },
  { label: "Receipts", permission: PERMISSIONS.RECEIPTS_VIEW },
  { label: "Firebase Sync", permission: PERMISSIONS.CLOUD_SYNC },
  { label: "Admin page", permission: PERMISSIONS.ADMIN_VIEW },
  { label: "Users (view)", permission: PERMISSIONS.USERS_VIEW },
  { label: "Users (manage)", permission: PERMISSIONS.USERS_MANAGE },
  { label: "Roles (manage)", permission: PERMISSIONS.ROLES_MANAGE },
  { label: "Export data", permission: PERMISSIONS.DATA_EXPORT },
  { label: "Import data", permission: PERMISSIONS.DATA_IMPORT },
  { label: "Reset data", permission: PERMISSIONS.DATA_RESET },
  { label: "Switch modules", permission: PERMISSIONS.MODULES_MANAGE },
  { label: "Carpets (view)", permission: PERMISSIONS.CARPET_VIEW },
  { label: "Carpets (book)", permission: PERMISSIONS.CARPET_CREATE },
  { label: "Carpets (manage)", permission: PERMISSIONS.CARPET_MANAGE },
  { label: "Carpet settings", permission: PERMISSIONS.CARPET_SETTINGS },
  { label: "Carpet notifications", permission: PERMISSIONS.CARPET_NOTIFY },
  { label: "Manage tenants", permission: PERMISSIONS.TENANTS_MANAGE },
];

export default function AdminDashboard() {
  const { state, addUser, updateUserRole, updateRolePermissions, deleteUser, resetAll, importState } = useStorage();
  const { user, isSuperAdmin } = useAuth();
  const { activeModule, switchModule } = useModules();
  const accessControl = normalizeAccessControl(state.accessControl);
  const can = (permission) => hasPermission(user?.role, permission, accessControl);
  const visibleRoleOptions = isSuperAdminRole(user?.role)
    ? ROLE_OPTIONS
    : ROLE_OPTIONS.filter((r) => r !== "super_admin" && r !== "admin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("cashier");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [apiUsers, setApiUsers] = useState(null);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPageSize, setUsersPageSize] = useState(10);

  const allUsers = useMemo(() => {
    let list;
    if (Array.isArray(apiUsers)) {
      list = apiUsers.map((u) => [u.username, { role: u.role, isActive: u.isActive, tenant: u.tenant || null, email: u.email || "" }]);
    } else {
      list = Object.entries(state.users || {}).map(([name, data]) => [name, data || {}]);
    }
    list = list.sort((a, b) => a[0].localeCompare(b[0]));
    if (isSuperAdminRole(user?.role)) return list;
    const myTenantId = user?.tenant?.id || user?.tenantId || null;
    const myName = (user?.username || user?.email?.split("@")[0] || "").toLowerCase();
    return list.filter(([name, data]) => {
      const sameName = String(name || "").toLowerCase() === myName;
      const sameTenant = myTenantId && (data?.tenant?.id === myTenantId || data?.tenantId === myTenantId);
      const isCustomer = ['home_owner','customer'].includes(data?.role || '');
      // Tenant admin sees own account and tenant customers/records; super admin sees all.
      return sameName || (myTenantId ? (sameTenant || isCustomer) : isCustomer);
    });
  }, [apiUsers, state.users, user]);
  const usersTotalPages = Math.max(1, Math.ceil(allUsers.length / usersPageSize));
  const usersSafePage = Math.min(usersPage, usersTotalPages);
  const users = allUsers.slice((usersSafePage - 1) * usersPageSize, usersSafePage * usersPageSize);

  const refreshUsers = async () => {
    try {
      const { collection, getDocs } = await import('firebase/firestore');
      const { db } = await import('../firebase');
      const snap = await getDocs(collection(db, 'users'));
      const rows = snap.docs.map((d) => {
        const data = d.data() || {};
        const email = data.email || '';
        const username = data.username || (email ? email.split('@')[0] : d.id);
        return { username, role: data.role || 'user', isActive: true, tenant: data.tenant || null, email, uid: d.id };
      });
      setApiUsers(rows);
    } catch (err) {
      console.warn('Could not load users from Firebase:', err.message);
    }
  };

  useEffect(() => { refreshUsers(); }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(""); setStatus("");
    if (!can(PERMISSIONS.USERS_MANAGE)) return setError("You do not have permission to manage users.");
    const name = username.trim();
    if (!name || !password) return setError("Username and password are required.");
    try {
      if (hasApi()) {
        const token = getSessionToken();
        const data = await apiFetch('/api/users.php', { method: 'POST', token, body: { username: name, password, role } });
        if (Array.isArray(data.users)) setApiUsers(data.users);
      } else {
        if (state.users?.[name]) return setError("User already exists. Use the role selector to change role.");
        addUser(name, password, role);
      }
      setUsername(""); setPassword(""); setRole("cashier");
      setStatus(`User ${name} added as ${roleLabel(role)}.`);
    } catch (err) {
      setError(err.message || "Failed to add user.");
    }
  };

  const onRoleChange = async (name, nextRole) => {
    setError(""); setStatus("");
    if (!can(PERMISSIONS.ROLES_MANAGE)) return setError("You do not have permission to change roles.");
    try {
      if (hasApi()) {
        const token = getSessionToken();
        const data = await apiFetch('/api/users.php', { method: 'PUT', token, body: { username: name, role: nextRole } });
        if (Array.isArray(data.users)) setApiUsers(data.users);
      } else {
        updateUserRole(name, nextRole);
      }
      setStatus(`Updated ${name} role to ${roleLabel(nextRole)}.`);
    } catch (err) {
      setError(err.message || "Failed to update role.");
    }
  };

  const onDelete = async (name) => {
    setError(""); setStatus("");
    if (!can(PERMISSIONS.USERS_MANAGE)) return setError("You do not have permission to delete users.");
    if (name === user?.username) return setError("You cannot delete your own logged-in account.");
    try {
      if (hasApi()) {
        const token = getSessionToken();
        const data = await apiFetch(`/api/users.php?username=${encodeURIComponent(name)}`, { method: 'DELETE', token, body: { username: name } });
        if (Array.isArray(data.users)) setApiUsers(data.users);
      } else {
        deleteUser(name);
      }
      setStatus(`User ${name} deleted.`);
    } catch (err) {
      setError(err.message || "Failed to delete user.");
    }
  };

  const togglePermission = (targetRole, permission) => {
    setError(""); setStatus("");
    if (!can(PERMISSIONS.ROLES_MANAGE)) return setError("You do not have permission to edit rights.");
    if (targetRole === "super_admin" || targetRole === "admin") {
      return setError("Super Admin/Admin full access is locked to prevent lockout.");
    }
    const current = permissionsForRole(targetRole, accessControl);
    const next = current.includes(permission)
      ? current.filter((p) => p !== permission)
      : [...current, permission];
    updateRolePermissions(targetRole, next);
    setStatus(`Updated ${roleLabel(targetRole)} rights.`);
  };

  const exportJson = () => {
    if (!can(PERMISSIONS.DATA_EXPORT)) return setError("No permission to export data.");
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "carwash-demo.json"; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    setStatus("Downloaded carwash-demo.json.");
  };

  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!can(PERMISSIONS.DATA_IMPORT)) { setError("No permission to import data."); e.target.value = ""; return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (importState(parsed)) setStatus(`Imported ${Object.keys(parsed.vehicles || {}).length} vehicles and ${(parsed.cashflow?.transactions || []).length} transactions.`);
        else setError("That file could not be imported.");
      } catch { setError("Invalid JSON file."); }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const onModuleChange = async (next) => {
    setError(""); setStatus("");
    try {
      await switchModule(next);
      setStatus(`Active module set to ${MODULE_LABELS[next]}.`);
    } catch (err) {
      setError(err.message || "Failed to switch module");
    }
  };

  const onReset = () => {
    if (!can(PERMISSIONS.DATA_RESET)) return setError("No permission to reset data.");
    if (!window.confirm("Reset all demo data and restore default users?")) return;
    resetAll();
    setStatus("All data reset. Default super admin restored (admin / 1234).");
  };

  return (
    <div className="container">
      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}>
          <h2 className="page-title">Admin / Access Control</h2>
          {can(PERMISSIONS.TENANTS_MANAGE) && <Link className="btn small" to="/tenants">ðŸ¢ Manage Tenants</Link>}
        </div>
        <p className="alert info">
          Signed in as <strong>{user?.username}</strong> ({roleLabel(user?.role)}).{" "}
          {isSuperAdmin ? "Super Admin has full access." : "Tenant admins can manage only their own account and customer records."}
        </p>
        {status && <p className="alert success">{status}</p>}
        {error && <p className="alert error">{error}</p>}

        <h3>Active Module</h3>
        <p style={{ color: "var(--muted)", fontSize: ".9rem" }}>
          {isSuperAdmin ? "Choose which business module(s) this tenant uses." : "Assigned business module:"}{" "}
          Currently: <strong>{MODULE_LABELS[activeModule]}</strong>.
        </p>
        <div style={{ display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
          {Object.values(ACTIVE_MODULES).map((m) => (
            <button
              key={m}
              className={`btn small ${activeModule === m ? "" : "secondary"}`}
              disabled={!isSuperAdmin || !can(PERMISSIONS.MODULES_MANAGE)}
              onClick={() => onModuleChange(m)}
            >
              {activeModule === m ? "âœ“ " : ""}{MODULE_LABELS[m]}
            </button>
          ))}
        </div>

        <h3>Users & Roles</h3>
        <table className="table">
          <thead>
            <tr><th>Username</th><th>Role</th><th>Access</th>{isSuperAdmin && <th>Actions</th>}</tr>
          </thead>
          <tbody>
            {users.map(([name, info]) => {
              const r = normalizeRole(info.role);
              const isSelf = name === user?.username;
              const protectedSuper = name === "admin";
              return (
                <tr key={name}>
                  <td data-label="Username">{name}{isSelf ? " (you)" : ""}</td>
                  <td data-label="Role">
                    <select
                      className="input"
                      value={r}
                      disabled={!isSuperAdmin || !can(PERMISSIONS.ROLES_MANAGE) || protectedSuper}
                      onChange={(e) => onRoleChange(name, e.target.value)}
                    >
                      {visibleRoleOptions.map((opt) => <option key={opt} value={opt}>{roleLabel(opt)}</option>)}
                    </select>
                  </td>
                  <td data-label="Access">{roleLabel(r)}</td>
                  {isSuperAdmin && (
                    <td data-label="Actions">
                      <button className="btn danger small" disabled={!can(PERMISSIONS.USERS_MANAGE) || isSelf || (protectedSuper && r === "super_admin")} onClick={() => onDelete(name)}>Delete</button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        <Pagination page={usersSafePage} totalPages={usersTotalPages} onPageChange={setUsersPage} pageSize={usersPageSize} onPageSizeChange={(n)=>{setUsersPageSize(n); setUsersPage(1);}} totalItems={allUsers.length} />
      </section>

      {isSuperAdmin && (<>
      <section className="card">
        <h3 className="page-title">Role Permissions (Editable)</h3>
        <p style={{ color: "var(--muted)", fontSize: ".9rem" }}>
          Tick/untick rights per role. Super Admin/Admin are locked to full access to prevent lockout.
        </p>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Module / Action</th>
                {ROLE_OPTIONS.map((r) => <th key={r}>{roleLabel(r)}</th>)}
              </tr>
            </thead>
            <tbody>
              {MODULES.map((m) => (
                <tr key={m.permission}>
                  <td data-label="Module">{m.label}</td>
                  {ROLE_OPTIONS.map((r) => {
                    const checked = hasPermission(r, m.permission, accessControl);
                    const locked = r === "super_admin" || r === "admin";
                    return (
                      <td key={r} data-label={roleLabel(r)} style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={locked || !can(PERMISSIONS.ROLES_MANAGE)}
                          onChange={() => togglePermission(r, m.permission)}
                          aria-label={`${roleLabel(r)} ${m.label}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3 className="page-title">Add User</h3>
        <form onSubmit={onSubmit}>
          <label htmlFor="new-user">Username</label>
          <input id="new-user" className="input" value={username} onChange={(e) => setUsername(e.target.value)} required />
          <label htmlFor="new-pass">Password</label>
          <input id="new-pass" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <label htmlFor="new-role">Role</label>
          <select id="new-role" className="input" value={role} onChange={(e) => setRole(e.target.value)}>
            {visibleRoleOptions.map((opt) => <option key={opt} value={opt}>{roleLabel(opt)}</option>)}
          </select>
          <div className="form-actions">
            <button className="btn" type="submit" disabled={!can(PERMISSIONS.USERS_MANAGE)}>Add user</button>
          </div>
        </form>
      </section>

      <section className="card">
        <h3 className="page-title">Backup & restore JSON</h3>
        <div className="form-actions">
          <button className="btn" onClick={exportJson} disabled={!can(PERMISSIONS.DATA_EXPORT)}>Download JSON</button>
          <label className="btn secondary" style={{ margin: 0, opacity: can(PERMISSIONS.DATA_IMPORT) ? 1 : 0.6 }}>
            Import JSON
            <input type="file" accept="application/json,.json" onChange={importJson} style={{ display: "none" }} disabled={!can(PERMISSIONS.DATA_IMPORT)} />
          </label>
        </div>
      </section>

      <section className="card">
        <h3 className="page-title">Danger zone</h3>
        <p>Erases all vehicles, cash-flow entries, reports and users (restores default super admin).</p>
        <button className="btn danger" onClick={onReset} disabled={!can(PERMISSIONS.DATA_RESET)}>Reset All Data</button>
      </section>

      <WhatsAppSettings />
      </>)}

      <p style={{ textAlign: "right" }}><Link to="/dashboard">Back to Dashboard</Link></p>
    </div>
  );
}



