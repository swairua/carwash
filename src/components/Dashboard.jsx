import React from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import { useAuth } from "../contexts/AuthContext";
import { todayISO, totals } from "../utils/finance";

export default function Dashboard() {
  const { getVehicles, getCashflow, getReports, resetAll } = useStorage();
  const { user } = useAuth();

  const vehicles = getVehicles();
  const transactions = getCashflow().transactions;
  const reports = getReports();
  const { income, expense, net } = totals(transactions);

  const today = todayISO();
  const todayTotals = totals(transactions.filter((t) => t.date === today));
  const todayWashes = vehicles.filter((v) => v.lastWash === today).length;

  return (
    <main className="container">
      <section className="card">
        <h2 className="page-title">📊 Dashboard</h2>
        <div className="stat-grid">
          <div className="stat-card"><strong>Vehicles</strong><div className="value">{vehicles.length}</div></div>
          <div className="stat-card"><strong>Income (Ksh)</strong><div className="value">{income.toFixed(2)}</div></div>
          <div className="stat-card"><strong>Expenses (Ksh)</strong><div className="value">{expense.toFixed(2)}</div></div>
          <div className="stat-card"><strong>Net (Ksh)</strong><div className="value">{net.toFixed(2)}</div></div>
          <div className="stat-card"><strong>Reports</strong><div className="value">{reports.length}</div></div>
        </div>
        <div className="form-actions">
          <Link className="btn" to="/wash">🚿 New Wash Entry</Link>
          <Link className="btn secondary" to="/vehicles">🚗 Manage Vehicles</Link>
          <Link className="btn" to="/cashflow">💰 Cash-Flow</Link>
          <Link className="btn" to="/reports">🖼️ Image Reports</Link>
          <Link className="btn secondary" to="/summary">📅 Daily Summary</Link>
        </div>
      </section>

      <section className="card">
        <h3 className="page-title">📅 Today ({today})</h3>
        <div className="stat-grid">
          <div className="stat-card"><strong>Washes</strong><div className="value">{todayWashes}</div></div>
          <div className="stat-card"><strong>Income (Ksh)</strong><div className="value">{todayTotals.income.toFixed(2)}</div></div>
          <div className="stat-card"><strong>Expenses (Ksh)</strong><div className="value">{todayTotals.expense.toFixed(2)}</div></div>
          <div className="stat-card"><strong>Net (Ksh)</strong><div className="value">{todayTotals.net.toFixed(2)}</div></div>
        </div>
        <Link to="/summary" style={{ fontWeight: 600 }}>Open full income statement →</Link>
      </section>

      {user?.role === "admin" && (
        <div style={{ textAlign: "right" }}>
          <button className="btn danger small" onClick={resetAll}>🔄 Reset All Data</button>
        </div>
      )}
    </main>
  );
}
