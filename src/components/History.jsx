import React, { useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../firebase";
import Pagination from "./Pagination";

export default function History() {
  const [washes, setWashes] = useState([]);
  const [cashflow, setCashflow] = useState([]);
  const [tab, setTab] = useState("wash");
  const [date, setDate] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const [w, c] = await Promise.all([
          getDocs(query(collection(db, "washHistory"), orderBy("createdAt", "desc"))),
          getDocs(query(collection(db, "cashflowHistory"), orderBy("createdAt", "desc"))),
        ]);
        if (!alive) return;
        setWashes(w.docs.map((d) => ({ id: d.id, ...d.data() })));
        setCashflow(c.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        if (alive) setError(err?.message || "Could not load history from Firebase");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const rows = useMemo(() => {
    const src = tab === "wash" ? washes : cashflow;
    return src.filter((r) => {
      const d = String(r.lastWash || r.date || r.createdAt || "").slice(0, 10);
      if (date && d !== date) return false;
      if (q) {
        const hay = JSON.stringify(r).toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [washes, cashflow, tab, date, q]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = rows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const income = rows.filter((r) => r.type === "income").reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const expense = rows.filter((r) => r.type === "expense").reduce((s, r) => s + (Number(r.amount) || 0), 0);

  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">🕘 Historical Records</h2>
        <p className="alert info">Records are read directly from Firebase (<code>washHistory</code> and <code>cashflowHistory</code>) and remain available across sessions/devices.</p>
        {error && <p className="alert error">{error}</p>}

        <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap", alignItems: "end" }}>
          <div>
            <label htmlFor="h-tab">Record Type</label>
            <select id="h-tab" className="input" value={tab} onChange={(e) => { setTab(e.target.value); setPage(1); }}>
              <option value="wash">Washes</option>
              <option value="cashflow">Cash-Flow</option>
            </select>
          </div>
          <div>
            <label htmlFor="h-date">Date</label>
            <input id="h-date" className="input" type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} />
          </div>
          <div style={{ flex: "2 1 200px" }}>
            <label htmlFor="h-q">Search</label>
            <input id="h-q" className="input" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Plate, description, reference..." />
          </div>
        </div>

        <p style={{ color: "var(--muted)", fontSize: ".9rem", marginTop: ".75rem" }}>
          {rows.length} records · Income <strong>Ksh {income.toFixed(2)}</strong> · Expenses <strong>Ksh {expense.toFixed(2)}</strong>
        </p>

        {loading ? <p>Loading history...</p> : rows.length === 0 ? (
          <p>No historical records found{date ? ` for ${date}` : ""}.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead><tr><th>Date / Recorded</th><th>Details</th><th>Amount</th><th>Payment</th></tr></thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id}>
                    <td data-label="Date">{r.lastWash || r.date || String(r.createdAt || "").slice(0, 10)}<br /><small>{String(r.createdAt || "").slice(0, 19).replace("T", " ")}</small></td>
                    <td data-label="Details">{tab === "wash" ? `${r.plate || ""} · ${r.model || ""} · ${r.service || ""}` : `${r.description || ""} (${r.type || ""})`}</td>
                    <td data-label="Amount">Ksh {Number(r.payment ?? r.amount ?? 0).toFixed(2)}</td>
                    <td data-label="Payment">{r.paymentMethod || "-"} {r.paymentReference || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={safePage} totalPages={totalPages} onPageChange={(p) => setPage(p)} pageSize={pageSize} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} totalItems={rows.length} />
      </section>
    </div>
  );
}
