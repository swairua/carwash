import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useStorage } from "../contexts/StorageContext";
import { useModules } from "../contexts/ModuleContext";
import { landingPath } from "../routes/ModuleRoute";

export default function LoginForm() {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("123456");
  const { user, login } = useAuth();
  const { state } = useStorage();
  const { activeModule, refresh } = useModules();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) navigate(landingPath(user, activeModule, state.accessControl), { replace: true });
  }, [user, activeModule, state.accessControl, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const ok = await login(username, password);
      if (!ok) {
        alert("Invalid credentials - try admin / 123456");
        setIsSubmitting(false);
        return;
      }
      await refresh();
    } catch (err) {
      alert(err.message || "Login failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="container">
      <form className="card login-card" onSubmit={onSubmit}>
        <h2 className="page-title">CarWash &amp; Carpet Cleaning - Login</h2>
        <label htmlFor="user">User</label>
        <input id="user" className="input" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
        <label htmlFor="pass">Password</label>
        <input id="pass" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <div className="form-actions">
          <button className="btn block" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign In'}
            {isSubmitting && <span className="spinner" />}
          </button>
        </div>
                <p className="alert info">
          Demo logins: <strong>admin</strong> / <strong>123456</strong> (Super Admin) � <strong>cashier</strong> / <strong>100000</strong> (Car Wash Cashier) � <strong>carwash</strong> / <strong>123456</strong> (Car Wash Tenant Admin) � <strong>carpet</strong> / <strong>123456</strong> (Carpet Tenant Admin) � <strong>homeowner</strong> / <strong>123456</strong> (Customer (Car Wash/Carpet)).
        </p>
      </form>
    </main>
  );
}