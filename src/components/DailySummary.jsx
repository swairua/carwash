import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";

const today = () => new Date().toISOString().split("T")[0];

export default function DailySummary() {
  const { state, getVehicles, getCashflow } = useStorage();
  const [date, setDate] = useState(today());

  const transactions = getCashflow().transactions.filter((t) => t.date === date);
  const vehicles = getVehicles().filter((v) => v.lastWash === date);
  const income = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);

  const byService = vehicles.reduce((acc, v) => {
    const svc = v.service || "Normal Wash";
    acc[svc] = (acc[svc] || 0) + Number(v.payment || 0);
    return acc;
  }, {});

  return (
    <div className="container">
      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <h2 className="page-title">📅 Daily Summary</h2>
          <input className="input" style={{ maxWidth: 190 }} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div className="stat-grid">
          <div className="stat-card"><strong>Washes</strong><div className="value">{vehicles.length}</div></div>
          <div className="stat-card"><strong>Income (Ksh)</strong><div className="value">{income.toFixed(2)}</div></div>
          <div className="stat-card"><strong>Expenses (Ksh)</strong><div className="value">{expense.toFixed(2)}</div></div>
          <div className="stat-card"><strong>Net (Ksh)</strong><div className="value">{(income - expense).toFixed(2)}</div></div>
        </div>

        <h3>Service breakdown</h3>
        {Object.keys(byService).length === 0 ? (
          <p>No washes recorded for {date}.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Service</th><th>Count</th><th>Total (Ksh)</th></tr></thead>
            <tbody>
              {Object.entries(byService).map(([svc, total]) => (
                <tr key={svc}>
                  <td data-label="Service">{svc}</td>
                  <td data-label="Count">{vehicles.filter((v) => (v.service || "Normal Wash") === svc).length}</td>
                  <td data-label="Total">{total.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h3 className="page-title">🧾 Transactions on {date}</h3>
        {transactions.length === 0 ? (
          <p>No transactions on this date.</p>
        ) : (
          <ul className="item-list">
            {transactions.map((t) => (
              <li key={t.id}>
                <div className="grow">
                  <strong>{t.type === "income" ? "+" : "−"} Ksh {t.amount.toFixed(2)}</strong><br />
                  <span style={{ color: "var(--muted)" }}>{t.description}</span>
                </div>
                <span style={{ color: "var(--muted)", fontSize: ".85rem" }}>{t.date}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p style={{ textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </div>
  );
}
