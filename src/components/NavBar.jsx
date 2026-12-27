import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useStorage } from "../contexts/StorageContext";
import { useModules } from "../contexts/ModuleContext";
import { landingPath } from "../routes/ModuleRoute";
import { MODULE_LABELS } from "../utils/modules";
import { PERMISSIONS, hasPermission, isSuperAdminRole, roleLabel } from "../utils/access";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";

const CARWASH_PAGES = [
  { to: "/wash", label: "Wash Entry", icon: "🚿", permission: PERMISSIONS.WASH_USE },
  { to: "/dashboard", label: "Dashboard", icon: "📊", permission: PERMISSIONS.DASHBOARD_VIEW },
  { to: "/summary", label: "Daily Summary", icon: "📅", permission: PERMISSIONS.DASHBOARD_VIEW },
  { to: "/closing", label: "Closing Sheet", icon: "🔒", permission: PERMISSIONS.CASHFLOW_VIEW },
  { to: "/vehicles", label: "Vehicles", icon: "🚗", permission: PERMISSIONS.VEHICLES_VIEW },
  { to: "/cashflow", label: "Cash-Flow", icon: "💰", permission: PERMISSIONS.CASHFLOW_VIEW },
  { to: "/reports", label: "Reports", icon: "🖼️", permission: PERMISSIONS.REPORTS_VIEW },
  { to: "/history", label: "History", icon: "🕘", permission: PERMISSIONS.REPORTS_VIEW },
];

const CARPET_PAGES = [
  { to: "/carpet/book", label: "Book Carpet", icon: "🧼", permission: PERMISSIONS.CARPET_CREATE },
  { to: "/carpet/my", label: "My Carpets", icon: "📋", permission: PERMISSIONS.CARPET_VIEW },
  { to: "/carpet/jobs", label: "Carpet Jobs", icon: "🧺", permission: PERMISSIONS.CARPET_MANAGE },
  { to: "/carpet/settings", label: "Carpet Settings", icon: "⚙️", permission: PERMISSIONS.CARPET_SETTINGS },
  { to: "/carpet/inbox", label: "Inbox", icon: "📨", permission: PERMISSIONS.CARPET_VIEW },
  { to: "/carpet/notifications", label: "Notifications", icon: "🔔", permission: PERMISSIONS.CARPET_NOTIFY },
];

const ADMIN_PAGES = [
  { to: "/tenants", label: "Tenants", icon: "🏢", permission: PERMISSIONS.TENANTS_MANAGE },
  { to: "/admin", label: "Admin", icon: "🛡️", permission: PERMISSIONS.ADMIN_VIEW },
  { to: "/logs", label: "Logs", icon: "📜", permission: PERMISSIONS.ADMIN_VIEW },
];

export default function NavBar() {
  const { user, logout, tenant } = useAuth();
  const { state, syncInfo } = useStorage();
  const { activeModule, canUsePath } = useModules();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => { setOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!user || !canUsePath("carpet")) { setUnread(0); return; }
    const check = async () => {
      try {
        const snap = await getDocs(collection(db, "carpetInAppNotifications"));
        const count = snap.docs.filter((d) => {
          const n = d.data();
          return !n.isRead && (n.ownerUid === user.uid || n.ownerUsername === (user.username || user.email?.split("@")[0]));
        }).length;
        setUnread(count);
      } catch { /* ignore */ }
    };
    check();
    const timer = setInterval(check, 20000);
    window.addEventListener("carwash:inapp-changed", check);
    return () => { clearInterval(timer); window.removeEventListener("carwash:inapp-changed", check); };
  }, [user, activeModule]);

  const home = user ? landingPath(user, activeModule, state.accessControl) : "/";
  const showCarwash = canUsePath("carwash");
  const showCarpet = canUsePath("carpet");
  const filterPages = (list) => user
    ? list.filter((p) => !p.permission || hasPermission(user.role, p.permission, state.accessControl))
    : [];
  const carwash = filterPages(CARWASH_PAGES);
  const carpet = filterPages(CARPET_PAGES);
  const admin = filterPages(ADMIN_PAGES).filter((p) => {
    if (isSuperAdminRole(user?.role)) return true;
    // Tenant admins: no global tenant management/logs; keep only own-scope admin page
    if (p.to === "/tenants" || p.to === "/logs") return false;
    return true;
  });

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    navigate("/", { replace: true });
  };

  const renderLink = (p) => (
    <Link
      key={p.to}
      to={p.to}
      className={`nav-link ${location.pathname === p.to ? "active" : ""}`}
      onClick={() => setOpen(false)}
    >
      <span className="nav-icon" aria-hidden="true">{p.icon}</span>
      <span>{p.label}{p.to === "/carpet/inbox" && unread > 0 ? ` (${unread})` : ""}</span>
    </Link>
  );

  return (
    <>
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand">
          <Link to={home} onClick={() => setOpen(false)}>
            <span className="brand-icon">🧼</span>
            <span>CarWash <small>Demo</small></span>
          </Link>
          <button className="sidebar-close" aria-label="Close menu" onClick={() => setOpen(false)}>✕</button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <p className="nav-caption">TENANT: {tenant?.name || "Default"} · {MODULE_LABELS[activeModule]}</p>
          {showCarwash && carwash.length > 0 && <p className="nav-caption">CAR WASH</p>}
          {showCarwash && carwash.map(renderLink)}
          {showCarpet && carpet.length > 0 && <p className="nav-caption">CARPET CLEANING</p>}
          {showCarpet && carpet.map(renderLink)}
          {admin.length > 0 && <p className="nav-caption">ADMINISTRATION</p>}
          {admin.map(renderLink)}
          {!user && <Link to="/" className="nav-link" onClick={() => setOpen(false)}><span className="nav-icon">🔑</span><span>Login</span></Link>}
        </nav>

        <div className="sidebar-foot">
          {user && (
            <button className="nav-link logout" onClick={handleLogout}>
              <span className="nav-icon" aria-hidden="true">🚪</span>
              <span>Logout ({user.username || user.email?.split("@")[0] || "user"} · {roleLabel(user.role)})</span>
            </button>
          )}
          <small>Module: {MODULE_LABELS[activeModule]} · Sync: {syncInfo?.status || "idle"}{syncInfo?.pending ? " (pending)" : ""}</small>
        </div>
      </aside>

      <div className={`sidebar-overlay ${open ? "show" : ""}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <div className="mobile-topbar">
        <button className="hamburger" aria-label="Open navigation menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>☰</button>
        <Link to={home} className="mobile-brand" onClick={() => setOpen(false)}>
          🧼 CarWash <small>Demo</small>
        </Link>
      </div>
    </>
  );
}
