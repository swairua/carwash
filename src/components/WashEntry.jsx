import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";

export default function WashEntry() {
  const [plate, setPlate] = useState("");
  const [model, setModel] = useState("");
  const [service, setService] = useState("Normal Wash");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState("");
  const [done, setDone] = useState("");
  const [lastReceipt, setLastReceipt] = useState("");
  const { addVehicle, addCashflowTx, addImageReport } = useStorage();

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setPreview(ev.target.result);
      reader.readAsDataURL(file);
    } else {
      setPreview("");
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const value = Math.abs(Number(amount) || 0);
    if (!plate || !model || value <= 0) {
      alert("Number plate, model and a payment greater than zero (Ksh) are required");
      return;
    }

    // 1️⃣ Payment received (income in Ksh) – create the transaction first
    const transactionId = addCashflowTx({
      type: "income",
      amount: value,
      description: `${service} – ${model} ${plate.toUpperCase()}`,
      category: "Wash Services",
    });

    // 2️⃣ Vehicle / car entry, linked to the exact payment
    const vehicleId = addVehicle("admin", {
      model,
      type: model,
      plate: plate.toUpperCase(),
      color: "",
      lastWash: new Date().toISOString().split("T")[0],
      image: preview || null,
      payment: value,
      service,
      transactionId,
    });

    // 3️⃣ Image + note report for the wash
    addImageReport(vehicleId, {
      note: note || `${service} – ${model} ${plate.toUpperCase()}`,
      imageBase64: preview || null,
    });

    setDone(`${plate.toUpperCase()} recorded – Ksh ${value.toFixed(2)} received.`);
    setLastReceipt(vehicleId);
    setPlate(""); setModel(""); setAmount(""); setNote(""); setPreview("");
  };

  return (
    <div className="container">
      <form className="card" onSubmit={onSubmit}>
        <h2 className="page-title">🚿 Wash Entry</h2>
        <p className="alert info">
          Record a car as it enters the yard: number plate, model, photo and payment in Kenyan Shillings.
        </p>

        <label htmlFor="plate">Number Plate</label>
        <input id="plate" className="input" value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="e.g. KCA 123A" required />

        <label htmlFor="model">Model</label>
        <input id="model" className="input" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Toyota Vitz" required />

        <label htmlFor="service">Service</label>
        <select id="service" className="input" value={service} onChange={(e) => setService(e.target.value)}>
          <option>Normal Wash</option>
          <option>Premium Wash</option>
          <option>Interior Cleaning</option>
          <option>Detailing</option>
        </select>

        <label htmlFor="amount">Payment (Ksh)</label>
        <input id="amount" className="input" type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 500" required />

        <label htmlFor="wash-image">Upload Image</label>
        <input id="wash-image" className="input" type="file" accept="image/*" capture="environment" onChange={handleFile} />
        {preview && <img src={preview} alt="vehicle preview" style={{ width: 110, marginTop: ".5rem", borderRadius: 10 }} />}

        <label htmlFor="note">Note (optional)</label>
        <textarea id="note" className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Condition, service notes..." />

        <div className="form-actions">
          <button className="btn" type="submit">Record Wash</button>
          <Link className="btn secondary" to="/dashboard">Cancel</Link>
        </div>

        {done && (
          <div className="alert success">
            {done}
            {lastReceipt && (
              <div style={{ marginTop: ".5rem" }}>
                <Link className="btn small" to={`/receipt/${lastReceipt}`}>🧾 View / Print Receipt</Link>
              </div>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
