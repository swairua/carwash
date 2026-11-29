import React from "react";
import { useStorage } from "../contexts/StorageContext";
import { Link } from "react-router-dom";

export default function VehicleList() {
  const { getVehicles, deleteVehicle } = useStorage();
  const vehicles = getVehicles();

  return (
    <section style={{ maxWidth: "600px", margin: "auto" }}>
      <h3>🚗 Vehicle Registry</h3>
      {vehicles.length === 0 ? (
        <p>No vehicles yet. Add one above.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {vehicles.map((v) => (
            <li key={v.id} style={{ borderBottom: "1px solid #ddd", padding: "0.5rem", marginBottom: "0.5rem" }}>
              <strong>Plate:</strong> {v.plate} &nbsp; <strong>Type:</strong> {v.type} &nbsp; <strong>Color:</strong> {v.color}<br />
              {v.image ? (
                <img src={v.image} style={{ width: 50, verticalAlign: "middle" }} />
              ) : null}
              <button
                style={{ float: "right", marginLeft: "0.5rem", background: "#ffdddd", border: "none", padding: "0.2rem 0.4rem", borderRadius: "4px" }}
                onClick={() => deleteVehicle(v.id)}
              >
                Del
              </button>
            </li>
          ))}
        </ul>
      )}
      <p style={{ marginTop: "1rem", textAlign: "right" }}><Link to="/dashboard">↩️ Back to Dashboard</Link></p>
    </section>
  );
}