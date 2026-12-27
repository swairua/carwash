import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import Pagination from "./Pagination";

export default function ReportList() {
  const { getReports, deleteImageReport } = useStorage();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const all = getReports();
  const totalPages = Math.max(1, Math.ceil(all.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const reports = all.slice((safePage - 1) * pageSize, safePage * pageSize);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  return (
    <section className="card">
      <h3 className="page-title">🖼️ Image Reports</h3>
      {reports.length === 0 ? (
        <p>No reports yet.</p>
      ) : (
        <ul className="item-list">
          {reports.map((r) => (
            <li key={r.id}>
              {r.image && <img className="thumb" src={r.image} alt="report" />}
              <div className="grow">
                <small style={{ color: "var(--muted)" }}>{new Date(r.capturedAt).toLocaleString()}</small><br />
                <strong>{r.note || "No note"}</strong>
              </div>
              <button className="btn danger small" onClick={() => deleteImageReport(r.id)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} pageSize={pageSize} onPageSizeChange={setPageSize} totalItems={all.length} />
      <p style={{ marginTop: "1rem", textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </section>
  );
}
