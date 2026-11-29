import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const PAGES = [
  { to: "/wash", label: "Wash Entry", icon: "🚿" },
  { to: "/dashboard", label: "Dashboard", icon: "📊" },
  { to: "/summary", label: "Daily Summary", icon: "📅" },
  { to: "/closing", label: "Closing Sheet", icon: "🔒" },
  { to: "/cloud", label: "Cloud Data", icon: "☁️" },
  { to: "/vehicles", label: "Vehicles", icon: "🚗" },
  { to: "/cashflow", label: "Cash-Flow", icon: "💰" },
  { to: "/reports", label: "Reports", icon: "🖼️" },
  { to: "/admin", label: "Admin", icon: "🛡️", adminOnly: true },
];

export default function NavBar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  // close the sidebar drawer whenever the route changes
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const pages = user
    ? PAGES.filter((p) => !p.adminOnly || user.role === "admin")
    : [];

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/", { replace: true });
  };

  return (
    <>
      {/* ---------- Left sidebar (always visible on desktop, drawer on mobile) ---------- */}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand">
          <Link to={user ? "/dashboard" : "/"} onClick={() => setOpen(false)}>
            <span className="brand-icon">🧼</span>
            <span>CarWash <small>Demo</small></span>
          </Link>
          <button className="sidebar-close" aria-label="Close menu" onClick={() => setOpen(false)}>×</button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <p className="nav-caption">MENU</p>
          {pages.map((p) => (
            <Link
              key={p.to}
              to={p.to}
              className={`nav-link ${location.pathname === p.to ? "active" : ""}`}
              onClick={() => setOpen(false)}
            >
              <span className="nav-icon" aria-hidden="true">{p.icon}</span>
              <span>{p.label}</span>
            </Link>
          ))}
          {!user && (
            <Link to="/" className="nav-link" onClick={() => setOpen(false)}>
              <span className="nav-icon" aria-hidden="true">🔑</span>
              <span>Login</span>
            </Link>
          )}
        </nav>

        <div className="sidebar-foot">
          {user && (
            <button className="nav-link logout" onClick={handleLogout}>
              <span className="nav-icon" aria-hidden="true">🚪</span>
              <span>Logout ({user.username})</span>
            </button>
          )}
          <small>Demo · JSON in localStorage</small>
        </div>
      </aside>

      {/* ---------- Mobile overlay ---------- */}
      <div
        className={`sidebar-overlay ${open ? "show" : ""}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      {/* ---------- Mobile top bar with hamburger ---------- */}
      <div className="mobile-topbar">
        <button
          className="hamburger"
          aria-label="Open navigation menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          ☰
        </button>
        <Link to={user ? "/dashboard" : "/"} className="mobile-brand" onClick={() => setOpen(false)}>
          🧼 CarWash <small>Demo</small>
        </Link>
      </div>
    </>
  );
}
