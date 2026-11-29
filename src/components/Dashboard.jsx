import React from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";

export default function Dashboard() {
  const { getVehicles, getCashflow, getReports, resetAll } = useStorage();

  const vehicles = getVehicles();
  const cashflow = getCashflow();
  const reports = getReports();
  const totalIncome = cashflow.transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <main className="container">
      <section className="card">
        <h2 className="page-title">📊 Dashboard</h2>
        <div className="stat-grid">
          <div className="stat-card">
            <strong>Vehicles</strong>
            <div className="value">{vehicles.length}</div>
          </div>
          <div className="stat-card">
            <strong>Cash-In</strong>
            <div className="value">Ksh {totalIncome.toFixed(2)}</div>
          </div>
          <div className="stat-card">
            <strong>Reports</strong>
            <div className="value">{reports.length}</div>
          </div>
        </div>
        <div className="form-actions">
          <Link className="btn" to="/wash">🚿 New Wash Entry</Link>
          <Link className="btn secondary" to="/vehicles">🚗 Manage Vehicles</Link>
          <Link className="btn" to="/cashflow">💰 Cash-Flow</Link>
          <Link className="btn" to="/reports">🖼️ Image Reports</Link>
        </div>
      </section>

      <div style={{ textAlign: "right" }}>
        <button className="btn danger small" onClick={resetAll}>🔄 Reset All Data</button>
      </div>
    </main>
  );
}
