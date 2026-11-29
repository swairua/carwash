import React from "react";
import { useStorage } from "../contexts/StorageContext";
import { Link } from "react-router-dom";

export default function CashFlowList() {
  const { getCashflow, deleteCashflowTx } = useStorage();
  const transactions = getCashflow().transactions;

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  return (
    <section style={{ maxWidth: "600px", margin: "auto" }}>
      <h3>💵 Cash‑Flow Log</h3>
      <p>
        <strong>Income:</strong> {totalIncome.toFixed(2)} €&nbsp;|&nbsp;
        <strong>Expense:</strong> {totalExpense.toFixed(2)} €
      </p>
      {transactions.length === 0 ? (
        <p>No transactions yet.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {transactions.map((t) => (
            <li key={t.id} style={{ borderBottom: "1px solid #eee", padding: "0.4rem", marginBottom: "0.4rem" }}>
              {t.date} – {t.type === "income" ? "+" : "−"} {t.amount.toFixed(2)} € {t.description}
              <button
                style={{ float: "right", marginLeft: "0.5rem", background: "#ffe", border: "none", padding: "0.2rem 0.4rem", borderRadius: "4px" }}
                onClick={() => deleteCashflowTx(t.id)}
              >
                Del
              </button>
            </li>
          ))}
        </ul>
      )}
      <p style={{ marginTop: "1rem", textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </section>
  );
}