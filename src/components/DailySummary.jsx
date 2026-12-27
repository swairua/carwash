import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import { asPositive, groupBy, todayISO, totals } from "../utils/finance";
import Pagination from "./Pagination";

export default function DailySummary() {
  const { getVehicles, getCashflow } = useStorage();
  const [date, setDate] = useState(todayISO());
  const [txPage, setTxPage] = useState(1);
  const [txPageSize, setTxPageSize] = useState(10);
  const [svcPage, setSvcPage] = useState(1);
  const [svcPageSize, setSvcPageSize] = useState(10);

  const allTransactions = getCashflow().transactions;
  const transactions = allTransactions.filter((t) => t.date === date);
  const vehicles = getVehicles().filter((v) => v.lastWash === date);
  const { income, expense, net } = totals(transactions);

  const incomeGroups = groupBy(transactions.filter((t) => t.type === "income"));
  const expenseGroups = groupBy(transactions.filter((t) => t.type === "expense"));

  const washIncome = asPositive(
    transactions
      .filter((t) => t.type === "income" && (t.category === "Wash Services" || t.description?.toLowerCase().includes("wash")))
      .reduce((s, t) => s + asPositive(t.amount), 0)
  );
  const otherIncome = Math.max(0, income - washIncome);

  const byService = vehicles.reduce((acc, v) => {
    const svc = v.service || "Normal Wash";
    acc[svc] = (acc[svc] || 0) + asPositive(v.payment);
    return acc;
  }, {});
  const serviceRows = Object.entries(byService);
  const svcTotalPages = Math.max(1, Math.ceil(serviceRows.length / svcPageSize));
  const svcSafePage = Math.min(svcPage, svcTotalPages);
  const serviceRowsPage = serviceRows.slice((svcSafePage - 1) * svcPageSize, svcSafePage * svcPageSize);
  const txTotalPages = Math.max(1, Math.ceil(transactions.length / txPageSize));
  const txSafePage = Math.min(txPage, txTotalPages);
  const transactionsPage = transactions.slice((txSafePage - 1) * txPageSize, txSafePage * txPageSize);

  const StatementRow = ({ label, value, strong }) => (
    <tr>
      <td data-label="Item"><strong>{label}</strong></td>
      <td data-label="Amount (Ksh)">{value.toFixed(2)}{strong && " ✔"}</td>
    </tr>
  );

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
          <div className="stat-card"><strong>Net (Ksh)</strong><div className="value">{net.toFixed(2)}</div></div>
        </div>
      </section>

      <section className="card">
        <h3 className="page-title">📄 Income Statement – {date}</h3>
        <table className="table">
          <thead><tr><th>Item</th><th>Amount (Ksh)</th></tr></thead>
          <tbody>
            <StatementRow label="Wash services income" value={washIncome} />
            <StatementRow label="Other income" value={otherIncome} />
            <StatementRow label="Total income" value={income} strong />
            {Object.entries(expenseGroups).map(([cat, total]) => (
              <StatementRow key={cat} label={`Expense: ${cat}`} value={-total} />
            ))}
            {Object.keys(expenseGroups).length === 0 && <StatementRow label="Expenses" value={0} />}
            <StatementRow label="Net income / profit" value={net} strong />
          </tbody>
        </table>
        <p style={{ color: "var(--muted)", fontSize: ".85rem" }}>
          Expenses are shown as negative amounts. Income and expense totals are computed from the same cash-flow records.
        </p>
      </section>

      <section className="card">
        <h3 className="page-title">🚿 Wash services by type</h3>
        {Object.keys(byService).length === 0 ? (
          <p>No washes recorded for {date}.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Service</th><th>Count</th><th>Total (Ksh)</th></tr></thead>
            <tbody>
              {serviceRowsPage.map(([svc, total]) => (
                <tr key={svc}>
                  <td data-label="Service">{svc}</td>
                  <td data-label="Count">{vehicles.filter((v) => (v.service || "Normal Wash") === svc).length}</td>
                  <td data-label="Total">{total.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pagination page={svcSafePage} totalPages={svcTotalPages} onPageChange={setSvcPage} pageSize={svcPageSize} onPageSizeChange={(n)=>{setSvcPageSize(n); setSvcPage(1);}} totalItems={serviceRows.length} />
      </section>

      <section className="card">
        <h3 className="page-title">🧾 Transactions on {date}</h3>
        {transactions.length === 0 ? (
          <p>No transactions on this date.</p>
        ) : (
          <>
            <ul className="item-list">
              {transactionsPage.map((t) => (
                <li key={t.id}>
                  <div className="grow">
                    <strong>{t.type === "income" ? "+" : "−"} Ksh {asPositive(t.amount).toFixed(2)}</strong><br />
                    <span style={{ color: "var(--muted)" }}>
                      {t.description} · {t.category || "Other"} · {t.paymentMethod || "Cash"}
                      {t.paymentReference ? ` · Ref: ${t.paymentReference}` : ""}
                    </span>
                  </div>
                  <span style={{ color: "var(--muted)", fontSize: ".85rem" }}>{t.date}</span>
                </li>
              ))}
            </ul>
            <Pagination page={txSafePage} totalPages={txTotalPages} onPageChange={setTxPage} pageSize={txPageSize} onPageSizeChange={(n)=>{setTxPageSize(n); setTxPage(1);}} totalItems={transactions.length} />
          </>
        )}
      </section>

      <p style={{ textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </div>
  );
}
