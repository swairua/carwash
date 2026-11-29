import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function LoginForm() {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("1234");
  const { login } = useAuth();
  const navigate = useNavigate();

  const onSubmit = (e) => {
    e.preventDefault();
    const ok = login(username, password);
    if (!ok) {
      alert("Invalid credentials – try admin / 1234");
    } else {
      navigate("/dashboard", { replace: true });
    }
  };

  return (
    <main className="container">
      <form className="card login-card" onSubmit={onSubmit}>
        <h2 className="page-title">🔑 CarWash Demo – Login</h2>
        <label htmlFor="user">User</label>
        <input
          id="user"
          className="input"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <label htmlFor="pass">Password</label>
        <input
          id="pass"
          className="input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="form-actions">
          <button className="btn block" type="submit">Sign In</button>
        </div>
        <p className="alert info">
          Demo logins: <strong>admin</strong> / <strong>1234</strong> (full access) &nbsp;·&nbsp; <strong>cashier</strong> / <strong>1000</strong> (no admin)
        </p>
      </form>
    </main>
  );
}
