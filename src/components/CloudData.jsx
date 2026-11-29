import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import { fetchCloud, stampOf } from "../utils/cloud";

const fmt = (value) => {
  const ms = stampOf(value);
  return ms ? new Date(ms).toLocaleString() : "never";
};

export default function CloudData() {
  const { state, syncInfo, syncNow, pullNow, pushNow } = useStorage();
  const [remote, setRemote] = useState(null);
  const [busy, setBusy] = useState(false);

  const refresh = async () => setRemote(await fetchCloud());

  useEffect(() => {
    refresh();
  }, []);

  const run = async (fn) => {
    setBusy(true);
    await fn();
    await refresh();
    setBusy(false);
  };

  const remoteVehicles = Object.values(remote?.vehicles || {});
  const localVehicles = Object.values(state.vehicles || {});
  const remoteTx = remote?.cashflow?.transactions || [];
  const localTx = state.cashflow?.transactions || [];

  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">☁️ Cloud Saved Data</h2>
        <p className="alert info">
          Vehicles, cash-flow and reports are saved to a shared cloud JSON store automatically.
          Open the app in another browser and the data loads on startup. Passwords are never synced.
        </p>

        <div className="stat-grid">
          <div className="stat-card">
            <strong>Sync status</strong>
            <div className="value" style={{ fontSize: "1.2rem", textTransform: "uppercase" }}>
              {syncInfo.status}
            </div>
          </div>
          <div className="stat-card">
            <strong>Last synced</strong>
            <div className="value" style={{ fontSize: "1.1rem" }}>{fmt(syncInfo.lastSynced)}</div>
          </div>
          <div className="stat-card">
            <strong>Cloud updated</strong>
            <div className="value" style={{ fontSize: "1.1rem" }}>{fmt(remote?.updatedAt || syncInfo.remoteUpdatedAt)}</div>
          </div>
        </div>

        <div className="form-actions">
          <button className="btn" disabled={busy} onClick={() => run(syncNow)}>🔄 Sync now</button>
          <button className="btn secondary" disabled={busy} onClick={() => run(pullNow)}>⬇️ Pull from cloud</button>
          <button className="btn secondary" disabled={busy} onClick={() => run(pushNow)}>⬆️ Push to cloud</button>
        </div>
      </section>

      <section className="card">
        <h3 className="page-title">📊 Cloud vs this browser</h3>
        <table className="table">
          <thead>
            <tr><th>Item</th><th>Cloud</th><th>This browser</th></tr>
          </thead>
          <tbody>
            <tr>
              <td data-label="Item">Vehicles</td>
              <td data-label="Cloud">{remoteVehicles.length}</td>
              <td data-label="This browser">{localVehicles.length}</td>
            </tr>
            <tr>
              <td data-label="Item">Transactions</td>
              <td data-label="Cloud">{remoteTx.length}</td>
              <td data-label="This browser">{localTx.length}</td>
            </tr>
            <tr>
              <td data-label="Item">Reports</td>
              <td data-label="Cloud">{Object.keys(remote?.imagesReports || {}).length}</td>
              <td data-label="This browser">{Object.keys(state.imagesReports || {}).length}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="card">
        <h3 className="page-title">🚗 Vehicles in cloud</h3>
        {remoteVehicles.length === 0 ? (
          <p>No cloud data yet. Record a wash or add a vehicle, then push.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Plate</th><th>Model</th><th>Payment</th></tr></thead>
            <tbody>
              {remoteVehicles.map((v) => (
                <tr key={v.id}>
                  <td data-label="Plate">{v.plate}</td>
                  <td data-label="Model">{v.model || v.type}</td>
                  <td data-label="Payment">Ksh {Number(v.payment || 0).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <p style={{ textAlign: "right" }}>
        <Link to="/dashboard">↩️ Back to Dashboard</Link>
      </p>
    </div>
  );
}
