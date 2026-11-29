import React from "react";
import { useStorage } from "../contexts/StorageContext";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const {
    addVehicle,
    deleteVehicle,
    getVehicles,
    addCashflowTx,
    deleteCashflowTx,
    getCashflow,
    addImageReport,
    deleteImageReport,
    getReports,
    resetAll,
  } = useStorage();

  const vehicles = getVehicles();
  const cashflow = getCashflow();
  const reports = getReports();

  const totalIncome = cashflow.transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <section style={{ padding: "1rem" }}>
      <h2>📊 Dashboard</h2>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "1rem",
        marginBottom: "2rem",
      }}>
        <div style={{ background: "#f0f8ff", padding: "1rem", borderRadius: "4px" }}>
          <strong>Vehicles</strong> <br /> {vehicles.length}
        </div>
        <div style={{ background: "#e0f7e0", padding: "1rem", borderRadius: "4px" }}>
          <strong>Cash‑In</strong> <br /> {totalIncome.toFixed(2)} €
        </div>
        <div style={{ background: "#fff8e1", padding: "1rem", borderRadius: "4px" }}>
          <strong>Reports</strong> <br /> {reports.length}
        </div>
      </div>

      <button
        style={{ marginBottom: "1rem", float: "right" }}
        onClick={resetAll}
      >
        🔄 Reset All Data
      </button>

      <div style={{ marginTop: "1rem" }}>
        <Link to="/vehicles">Manage Vehicles</Link> | <Link to="/cashflow">Cash‑Flow</Link> | <Link to="/reports">Image Reports</Link>
      </div>
    </section>
  );
}