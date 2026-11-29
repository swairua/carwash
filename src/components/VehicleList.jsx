import React from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";

export default function VehicleList() {
  const { getVehicles, deleteVehicle } = useStorage();
  const vehicles = getVehicles();

  return (
    <section className="card">
      <h3 className="page-title">🚗 Vehicle Registry</h3>
      {vehicles.length === 0 ? (
        <p>No vehicles yet. Record a wash to add one.</p>
      ) : (
        <ul className="item-list">
          {vehicles.map((v) => (
            <li key={v.id}>
              {v.image && <img className="thumb" src={v.image} alt={v.plate} />}
              <div className="grow">
                <strong>{v.plate}</strong><br />
                <span style={{ color: "var(--muted)" }}>
                  {v.model || v.type} {v.color ? `· ${v.color}` : ""} · {v.lastWash}
                </span>
                <br />
                <span style={{ color: "var(--primary-dark)", fontWeight: 700 }}>
                  Ksh {Number(v.payment || 0).toFixed(2)} · {v.service || "Normal Wash"}
                </span>
              </div>
              <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap" }}>
                <Link className="btn small" to={`/receipt/${v.id}`}>🧾 Receipt</Link>
                <button className="btn danger small" onClick={() => deleteVehicle(v.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p style={{ marginTop: "1rem", textAlign: "right" }}>
        <Link to="/dashboard">↩️ Back to Dashboard</Link>
      </p>
    </section>
  );
}
