import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listCarpetNotifications, resendCarpetNotification } from "../utils/carpetFirebase";
import Pagination from "./Pagination";

export default function CarpetNotifications() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (p = page, l = pageSize) => {
    setLoading(true); setError("");
    try {
      const d = await listCarpetNotifications({ page: p, limitCount: l });
      setItems(d.items || []); setTotal(d.total || 0); setTotalPages(d.totalPages || 1); setPage(d.page || p);
    } catch (e) { setError(e.message || "Failed to load notifications"); }
    finally { setLoading(false); }
  }, [page, pageSize]);

  useEffect(() => { load(1, pageSize); /* eslint-disable-next-line */ }, [pageSize]);

  const resend = async (id) => {
    setMessage(""); setError("");
    try {
      const d = await resendCarpetNotification(id);
      setMessage(`Resent: ${d.status} (${d.response})`);
      load(page, pageSize);
    } catch (e) { setError(e.message || "Resend failed"); }
  };

  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">Carpet Notifications</h2>
        <p style={{ color: "var(--muted)" }}>Notification records stored in Firebase (no external SMS/WhatsApp gateway configured in this build).</p>
        {message && <p className="alert success">{message}</p>}
        {error && <p className="alert error">{error}</p>}
        {items.length === 0 && !loading ? (
          <p>No notifications yet. They are created when admin updates a carpet job to Picked Up or Ready.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead><tr><th>Time</th><th>Job Ref</th><th>Event</th><th>Channel</th><th>Recipient</th><th>Status</th><th>Response</th><th></th></tr></thead>
              <tbody>
                {items.map((n) => (
                  <tr key={n.id}>
                    <td data-label="Time">{n.createdAt}</td>
                    <td data-label="Job Ref">{String(n.jobId||"").slice(0, 8)}...</td>
                    <td data-label="Event">{n.event}</td>
                    <td data-label="Channel">{n.channel}</td>
                    <td data-label="Recipient">{n.recipient || "-"}</td>
                    <td data-label="Status"><span className="badge">{n.status}</span></td>
                    <td data-label="Response" style={{ maxWidth: 260, whiteSpace: "normal" }}>{n.response || "-"}</td>
                    <td data-label=""><button className="btn small secondary" onClick={() => resend(n.id)}>Resend</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} onPageChange={load} pageSize={pageSize} onPageSizeChange={(n)=>{setPageSize(n); setPage(1);}} totalItems={total} />
      </section>
      <p style={{ textAlign: "right" }}><Link to="/carpet/jobs">Back to Carpet Jobs</Link></p>
    </div>
  );
}
