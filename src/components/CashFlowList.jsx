import React from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import { signedAmount, totals } from "../utils/finance";

export default function CashFlowList() {
  const { getCashflow, deleteCashflowTx } = useStorage();
  const transactions = [...getCashflow().transactions].sort((a, b) =>
    (b.date || "").localeCompare(a.date || "")
  );
  const { income, expense, net } = totals(transactions);

  return (
    <section className="card">
      <h3 className="page-title">💵 Cash-Flow Log</h3>
      <div className="stat-grid">
        <div className="stat-card"><strong>Income (Ksh)</strong><div className="value">{income.toFixed(2)}</div></div>
        <div className="stat-card"><strong>Expenses (Ksh)</strong><div className="value">{expense.toFixed(2)}</div></div>
        <div className="stat-card"><strong>Net (Ksh)</strong><div className="value">{net.toFixed(2)}</div></div>
      </div>

      {transactions.length === 0 ? (
        <p>No transactions yet.</p>
      ) : (
        <table className="table">
          <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Amount</th><th>Description</th><th></th></tr></thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id}>
                <td data-label="Date">{t.date}</td>
                <td data-label="Type">{t.type === "income" ? "Income" : "Expense"}</td>
                <td data-label="Category">{t.category || "Other"}</td>
                <td data-label="Amount">
                  {signedAmount(t) >= 0 ? "+" : "−"}Ksh {Math.abs(signedAmount(t)).toFixed(2)}
                </td>
                <td data-label="Description">{t.description}</td>
                <td data-label=""><button className="btn danger small" onClick={() => deleteCashflowTx(t.id)}>Del</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p style={{ marginTop: "1rem", textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </section>
  );
}
