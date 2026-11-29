import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav style={{ background: "#009688", color: "#fff", padding: ".8rem 0" }}>
      <div className="container">
        <h2 style={{ margin: 0, fontSize: "1.2rem" }}>CarWash Demo</h2>
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          <li><Link to="/dashboard" style={{ textDecoration: "none", color: "#fff" }}>Dashboard</Link></li>
          {user && (
            <li><Link to="/admin" style={{ textDecoration: "none", color: "#fff" }}>Admin</Link></li>
          )}
          <li>
            <button
              className="btn secondary"
              onClick={() => { logout(); navigate("/"); }}
            >
              Logout
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
