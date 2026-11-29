import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Link } from "react-router-dom";

export default function LoginForm() {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("1234");
  const { login } = useAuth();
  const onSubmit = (e) => {
    e.preventDefault();
    const ok = login(username, password);
    if (!ok) {
      alert("Invalid credentials – try `admin` / `1234`");
    }
  };
  return (
    <div style={{ maxWidth: "360px", margin: "4rem auto", padding: "2rem", border: "1px solid #ccc", borderRadius: "8px" }}>
      <h2 style={{ textAlign: "center" }}>CarWash Demo – Login</h2>
      <form onSubmit={onSubmit}>
        <label>User {username !== "admin" && <small>(change)</small>}
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </label>
        <label>Password {password !== "1234" && <small>(change)</small>}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <button type="submit" style={{ width: "100%", marginTop: "1rem" }}>Sign In</button>
      </form>
      <p style={{ marginTop: "1rem", textAlign: "center" }}>
        <Link to="/reset">Reset data</Link> (demo only)
      </p>
    </div>
  );
}