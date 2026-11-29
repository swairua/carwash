import React from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";

export default function ReportList() {
  const { getReports, deleteImageReport } = useStorage();
  const reports = getReports();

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
      <p style={{ marginTop: "1rem", textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </section>
  );
}
