import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function NotFound() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const home = user ? "/dashboard" : "/";

  return (
    <div className="container">
      <section className="card" style={{ textAlign: "center", padding: "3rem 1rem" }}>
        <div style={{ fontSize: "3.5rem" }}>🧭</div>
        <h2 className="page-title" style={{ justifyContent: "center" }}>Page not found</h2>
        <p style={{ color: "var(--muted)" }}>
          The page <code>{pathname}</code> does not exist in this app.
        </p>
        <div className="form-actions" style={{ justifyContent: "center" }}>
          <Link className="btn" to={home}>Go to {user ? "Dashboard" : "Login"}</Link>
          <Link className="btn secondary" to="/dashboard">Dashboard</Link>
        </div>
      </section>
    </div>
  );
}
