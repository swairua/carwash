import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listCarpetInbox, markCarpetInboxRead } from "../utils/carpetFirebase";
import Pagination from "./Pagination";

export default function CarpetInbox() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async (p = page, l = pageSize) => {
    setLoading(true); setError("");
    try {
      const d = await listCarpetInbox({ page: p, limitCount: l });
      setItems(d.items || []); setTotal(d.total || 0); setTotalPages(d.totalPages || 1);
      setUnread(d.unread || 0); setPage(d.page || p);
      window.dispatchEvent(new Event("carwash:inapp-changed"));
    } catch (e) { setError(e.message || "Failed to load inbox"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(1, pageSize); /* eslint-disable-next-line */ }, [pageSize]);

  const markRead = async (body) => {
    try {
      await markCarpetInboxRead(body);
      load(page, pageSize);
    } catch (e) { setError(e.message || "Could not mark as read"); }
  };

  return (
    <div className="container">
      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}>
          <h2 className="page-title">In-App Notifications {unread > 0 && <span className="badge">{unread} unread</span>}</h2>
          <button className="btn small secondary" disabled={!unread} onClick={() => markRead({ all: true })}>Mark all read</button>
        </div>
        <p style={{ color: "var(--muted)" }}>Notifications are stored in Firebase.</p>
        {error && <p className="alert error">{error}</p>}
        {items.length === 0 && !loading ? (
          <p>No in-app notifications yet.</p>
        ) : (
          <ul className="item-list">
            {items.map((n) => (
              <li key={n.id} style={{ opacity: n.isRead ? 0.7 : 1 }}>
                <div className="grow">
                  <strong>{n.title}</strong>
                  {!n.isRead && <span className="badge">New</span>}
                  <br />
                  <span>{n.message}</span>
                  <br />
                  <small style={{ color: "var(--muted)" }}>{n.createdAt} · Job {String(n.jobId || "").slice(0, 8)}... · For {n.ownerUsername}</small>
                </div>
                {!n.isRead && <button className="btn small secondary" onClick={() => markRead({ id: n.id })}>Mark read</button>}
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} totalPages={totalPages} onPageChange={(p) => load(p, pageSize)} pageSize={pageSize} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} totalItems={total} />
      </section>
      <p style={{ textAlign: "right" }}><Link to="/carpet/my">Back to My Carpets</Link></p>
    </div>
  );
}
