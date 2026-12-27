import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CARPET_STATUSES, STATUS_LABELS } from "../utils/carpet";
import { listCarpetJobs, updateCarpetJob } from "../utils/carpetFirebase";
import Pagination from "./Pagination";

export default function CarpetJobs() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async (p = page, l = pageSize, st = status, queryText = q) => {
    setLoading(true); setError("");
    try {
      const d = await listCarpetJobs({ page: p, limitCount: l, status: st, q: queryText });
      setItems(d.items || []); setTotal(d.total || 0); setTotalPages(d.totalPages || 1); setPage(d.page || p);
    } catch (e) { setError(e.message || "Failed to load jobs"); }
    finally { setLoading(false); }
  }, [page, pageSize, status, q]);

  useEffect(() => { load(1, pageSize, status, q); /* eslint-disable-next-line */ }, [pageSize, status]);

  const updateStatus = async (id, nextStatus) => {
    setMessage(""); setError("");
    try {
      const d = await updateCarpetJob({ id, status: nextStatus });
      const n = d.notifications || [];
      setMessage(`Status updated to ${STATUS_LABELS[nextStatus]}. ${n.length ? `Notification recorded (${n.map(x => `${x.channel}:${x.status}`).join(", ")}).` : "No external gateway configured; in-app record saved when applicable."}`);
      load(page, pageSize, status, q);
    } catch (e) { setError(e.message || "Status update failed"); }
  };

  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">Carpet Jobs</h2>
        <p className="alert info">Updating status to <strong>Picked Up</strong> or <strong>Ready for Collection</strong> records a notification in Firebase.</p>
        {message && <p className="alert success">{message}</p>}
        {error && <p className="alert error">{error}</p>}

        <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap", alignItems: "end" }}>
          <div style={{ flex: "1 1 160px" }}>
            <label htmlFor="cj-status">Status</label>
            <select id="cj-status" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All</option>
              {CARPET_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          </div>
          <div style={{ flex: "2 1 220px" }}>
            <label htmlFor="cj-q">Search</label>
            <input id="cj-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ref, owner, phone, carpet" />
          </div>
          <button className="btn" onClick={() => load(1, pageSize, status, q)} disabled={loading}>Search</button>
        </div>

        {items.length === 0 && !loading ? (
          <p style={{ marginTop: "1rem" }}>No carpet jobs found.</p>
        ) : (
          <div style={{ overflowX: "auto", marginTop: "1rem" }}>
            <table className="table">
              <thead>
                <tr><th>Ref / Date</th><th>Owner</th><th>Carpet</th><th>Delivery</th><th>Distance / Fee</th><th>Total</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {items.map((j) => (
                  <tr key={j.id}>
                    <td data-label="Ref"><small>{j.id.slice(0, 8)}...</small><br /><small>{j.createdAt}</small></td>
                    <td data-label="Owner"><strong>{j.ownerName}</strong> ({j.ownerUsername})<br /><small>{j.ownerPhone} · {j.ownerEmail}</small></td>
                    <td data-label="Carpet">
                      {j.image && <img className="thumb" src={j.image} alt="carpet" style={{ maxWidth: 60 }} />}<br />
                      {j.carpetType}{j.carpetMake ? ` · ${j.carpetMake}` : ""}<br />
                      <small>{j.areaSqm} m² · Std fee Ksh {Number(j.stdCleaningFee || 0).toFixed(2)}</small>
                    </td>
                    <td data-label="Delivery">{j.deliveryMethod === "pickup" ? `Pickup (${j.pickupAddress})` : "Drop-off"}</td>
                    <td data-label="Distance / Fee">{j.deliveryMethod === "pickup" ? `${j.distanceKm ?? 0} KM · Ksh ${Number(j.pickupFee || 0).toFixed(2)}` : "-"}</td>
                    <td data-label="Total">Ksh {Number(j.totalFee || 0).toFixed(2)}</td>
                    <td data-label="Status"><span className="badge">{STATUS_LABELS[j.status] || j.status}</span></td>
                    <td data-label="Action">
                      <select className="input" value={j.status} onChange={(e) => updateStatus(j.id, e.target.value)} style={{ maxWidth: 170 }}>
                        {CARPET_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} onPageChange={load} pageSize={pageSize} onPageSizeChange={(n)=>{setPageSize(n); setPage(1);}} totalItems={total} />
      </section>
      <p style={{ textAlign: "right" }}><Link to="/carpet/settings">Carpet Settings</Link></p>
    </div>
  );
}
