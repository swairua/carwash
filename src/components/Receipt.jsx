import React from "react";
import { Link, useParams } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";

export default function Receipt() {
  const { id } = useParams();
  const { state } = useStorage();
  const vehicle = state.vehicles[id];

  if (!vehicle) {
    return (
      <div className="container">
        <section className="card">
          <h2 className="page-title">Receipt not found</h2>
          <p>No wash record exists for this receipt.</p>
          <Link className="btn" to="/vehicles">Back to Vehicles</Link>
        </section>
      </div>
    );
  }

  const tx =
    state.cashflow.transactions.find((t) => t.id === vehicle.transactionId) ||
    state.cashflow.transactions.find(
      (t) => t.description && t.description.includes(vehicle.plate)
    );
  const amount = tx ? Math.abs(Number(tx.amount) || 0) : Number(vehicle.payment || 0);
  const method = tx?.paymentMethod || vehicle.paymentMethod || "Cash";
  const reference = tx?.paymentReference || vehicle.paymentReference || "";

  return (
    <div className="container">
      <section className="card receipt">
        <div className="receipt-head">
          <h2>🧼 CarWash Demo</h2>
          <p>Payment Receipt</p>
        </div>

        <table className="table receipt-table">
          <tbody>
            <tr><td data-label="Receipt No"><strong>Receipt No.</strong></td><td>{id.slice(0, 8).toUpperCase()}</td></tr>
            <tr><td data-label="Date"><strong>Date</strong></td><td>{vehicle.lastWash}</td></tr>
            <tr><td data-label="Number Plate"><strong>Number Plate</strong></td><td>{vehicle.plate}</td></tr>
            <tr><td data-label="Model"><strong>Model</strong></td><td>{vehicle.model || vehicle.type}</td></tr>
            <tr><td data-label="Service"><strong>Service</strong></td><td>{vehicle.service || "Normal Wash"}</td></tr>
            <tr><td data-label="Amount"><strong>Amount Paid</strong></td><td>Ksh {Number(amount).toFixed(2)}</td></tr>
            <tr><td data-label="Mode"><strong>Mode of Payment</strong></td><td>{method}</td></tr>
            <tr><td data-label="Reference"><strong>Payment Reference</strong></td><td>{reference || "—"}</td></tr>
          </tbody>
        </table>

        {vehicle.image && (
          <div style={{ marginTop: "1rem" }}>
            <strong>Vehicle photo</strong><br />
            <img src={vehicle.image} alt={vehicle.plate} style={{ width: 220, borderRadius: 10, marginTop: ".5rem" }} />
          </div>
        )}

        <p className="receipt-thanks">Thank you for choosing CarWash Demo.</p>

        <div className="form-actions no-print">
          <button className="btn" onClick={() => window.print()}>🖨️ Print Receipt</button>
          <button
            className="btn secondary"
            onClick={async () => {
              const text = `${vehicle.plate} – ${vehicle.model || vehicle.type} – ${vehicle.service || "Normal Wash"} – Ksh ${Number(amount).toFixed(2)} – ${method}${reference ? ` (Ref: ${reference})` : ""}`;
              try {
                if (navigator.share) {
                  await navigator.share({ title: "CarWash Receipt", text, url: window.location.href });
                } else {
                  await navigator.clipboard.writeText(`${text} ${window.location.href}`);
                  alert("Receipt details and link copied to clipboard.");
                }
              } catch {
                /* user cancelled */
              }
            }}
          >
            📤 Share
          </button>
          <Link className="btn secondary" to="/vehicles">Back</Link>
        </div>
      </section>
    </div>
  );
}
