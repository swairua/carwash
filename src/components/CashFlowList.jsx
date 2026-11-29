import React from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";

export default function CashFlowList() {
  const { getCashflow, deleteCashflowTx } = useStorage();
  const transactions = getCashflow().transactions;
  const totalIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);

  return (
    <section className="card">
      <h3 className="page-title">💵 Cash-Flow Log</h3>
      <p>
        <strong>Income:</strong> Ksh {totalIncome.toFixed(2)} &nbsp;|&nbsp;
        <strong>Expense:</strong> Ksh {totalExpense.toFixed(2)}
      </p>
      {transactions.length === 0 ? (
        <p>No transactions yet.</p>
      ) : (
        <table className="table">
          <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Description</th><th></th></tr></thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id}>
                <td data-label="Date">{t.date}</td>
                <td data-label="Type">{t.type === "income" ? "Income" : "Expense"}</td>
                <td data-label="Amount">{t.type === "income" ? "+" : "−"}Ksh {t.amount.toFixed(2)}</td>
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
