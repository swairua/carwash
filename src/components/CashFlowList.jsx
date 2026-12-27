import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import { signedAmount, totals } from "../utils/finance";
import { downloadCSV } from "../utils/export";
import Pagination from "./Pagination";

export default function CashFlowList() {
  const { getCashflow, deleteCashflowTx } = useStorage();
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const all = [...getCashflow().transactions].sort((a, b) =>
    (b.date || "").localeCompare(a.date || "")
  );
  const categories = [...new Set(all.map((t) => t.category || "Other"))];
  const q = search.trim().toLowerCase();

  const filtered = all.filter((t) => {
    if (type !== "all" && t.type !== type) return false;
    if (category !== "all" && (t.category || "Other") !== category) return false;
    if (q && !`${t.description} ${t.date} ${t.category || ""} ${t.paymentMethod || ""} ${t.paymentReference || ""}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const transactions = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  useEffect(() => { setPage(1); }, [type, category, search, pageSize]);
  const { income, expense, net } = totals(all);

  const exportCsv = () =>
    downloadCSV(
      all.map((t) => ({
        Date: t.date,
        Type: t.type,
        Category: t.category || "Other",
        AmountKsh: signedAmount(t).toFixed(2),
        PaymentMode: t.paymentMethod || "Cash",
        PaymentReference: t.paymentReference || "",
        Description: t.description,
      })),
      "carwash-cashflow.csv"
    );

  return (
    <section className="card">
      <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <h3 className="page-title">💵 Cash-Flow Log</h3>
        <button className="btn small secondary" onClick={exportCsv}>⬇️ CSV</button>
      </div>

      <div className="stat-grid">
        <div className="stat-card"><strong>Income (Ksh)</strong><div className="value">{income.toFixed(2)}</div></div>
        <div className="stat-card"><strong>Expenses (Ksh)</strong><div className="value">{expense.toFixed(2)}</div></div>
        <div className="stat-card"><strong>Net (Ksh)</strong><div className="value">{net.toFixed(2)}</div></div>
      </div>

      <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 140px" }}>
          <label htmlFor="cf-type">Type</label>
          <select id="cf-type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>
        <div style={{ flex: "1 1 140px" }}>
          <label htmlFor="cf-cat">Category</label>
          <select id="cf-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ flex: "2 1 220px" }}>
          <label htmlFor="cf-search">Search</label>
          <input id="cf-search" className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Description or date" />
        </div>
      </div>

      {transactions.length === 0 ? (
        <p>No transactions match.</p>
      ) : (
        <table className="table">
          <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Mode</th><th>Reference</th><th>Amount</th><th>Description</th><th></th></tr></thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id}>
                <td data-label="Date">{t.date}</td>
                <td data-label="Type">{t.type === "income" ? "Income" : "Expense"}</td>
                <td data-label="Category">{t.category || "Other"}</td>
                <td data-label="Mode">{t.paymentMethod || "Cash"}</td>
                <td data-label="Reference">{t.paymentReference || "—"}</td>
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
      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} pageSize={pageSize} onPageSizeChange={setPageSize} totalItems={filtered.length} />
      <p style={{ marginTop: "1rem", textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </section>
  );
}
