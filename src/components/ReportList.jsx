import React from "react";
import { useStorage } from "../contexts/StorageContext";
import { Link } from "react-router-dom";

export default function ReportList() {
  const { getReports, deleteImageReport } = useStorage();
  const reports = getReports();

  return (
    <section style={{ maxWidth: "600px", margin: "auto" }}>
      <h3>🖼️ Image Reports</h3>
      {reports.length === 0 ? (
        <p>No reports yet.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {reports.map((r) => {
            return (
              <li key={r.id} style={{ borderBottom: "1px solid #ddd", padding: "0.5rem", marginBottom: "0.5rem" }}>
                <strong>Vehicle ID:</strong> {r.vehicleId}
                <br />
                {r.image ? (
                  <img src={r.image} style={{ width: 80, verticalAlign: "middle", marginRight: "0.5rem" }} />
                ) : null}
                <strong>Note:</strong> {r.note}
                <br />
                <button
                  style={{ float: "right", marginLeft: "0.5rem", background: "#ffdddd", border: "none", padding: "0.2rem 0.4rem", borderRadius: "4px" }}
                  onClick={() => deleteImageReport(r.id)}
                >
                  Del
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p style={{ marginTop: "1rem", textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </section>
  );
}