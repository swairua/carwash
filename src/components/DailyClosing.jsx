import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import { todayISO, totals } from "../utils/finance";

export default function DailyClosing() {
  const { getCashflow, getVehicles } = useStorage();
  const [date, setDate] = useState(todayISO());
  const [opening, setOpening] = useState("0");
  const [actual, setActual] = useState("");

  const transactions = getCashflow().transactions.filter((t) => t.date === date);
  const { income, expense, net } = totals(transactions);
  const washes = getVehicles().filter((v) => v.lastWash === date).length;
  const expected = Number(opening || 0) + net;
  const difference = actual === "" ? null : Number(actual) - expected;

  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">🔒 Daily Closing Sheet</h2>
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 180px" }}>
            <label htmlFor="close-date">Date</label>
            <input id="close-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div style={{ flex: "1 1 180px" }}>
            <label htmlFor="opening">Opening cash (Ksh)</label>
            <input id="opening" className="input" type="number" step="0.01" value={opening} onChange={(e) => setOpening(e.target.value)} />
          </div>
          <div style={{ flex: "1 1 180px" }}>
            <label htmlFor="actual">Actual closing cash (Ksh)</label>
            <input id="actual" className="input" type="number" step="0.01" value={actual} onChange={(e) => setActual(e.target.value)} placeholder="Count the till" />
          </div>
        </div>

        <div className="stat-grid">
          <div className="stat-card"><strong>Washes</strong><div className="value">{washes}</div></div>
          <div className="stat-card"><strong>Income (Ksh)</strong><div className="value">{income.toFixed(2)}</div></div>
          <div className="stat-card"><strong>Expenses (Ksh)</strong><div className="value">{expense.toFixed(2)}</div></div>
          <div className="stat-card"><strong>Net (Ksh)</strong><div className="value">{net.toFixed(2)}</div></div>
          <div className="stat-card"><strong>Expected closing (Ksh)</strong><div className="value">{expected.toFixed(2)}</div></div>
        </div>

        {difference !== null && (
          <p className={`alert ${Math.abs(difference) < 0.01 ? "success" : "error"}`}>
            {Math.abs(difference) < 0.01
              ? "Tallied exactly – no difference."
              : `Difference: ${difference > 0 ? "+" : "−"}Ksh ${Math.abs(difference).toFixed(2)}`}
          </p>
        )}

        <p style={{ color: "var(--muted)", fontSize: ".85rem" }}>
          Expected closing = opening cash + wash income + other income − expenses.
        </p>
      </section>

      <p style={{ textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </div>
  );
}
