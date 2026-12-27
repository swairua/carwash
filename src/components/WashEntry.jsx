import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import { compressImage } from "../utils/image";
import { todayISO, PAYMENT_MODES } from "../utils/finance";
import { getSkipPhotoPref, setSkipPhotoPref } from "../utils/photoPrefs";
import { loadSession } from "../utils/storage";

const PRICES = {
  "Normal Wash": 500,
  "Premium Wash": 800,
  "Interior Cleaning": 1200,
  Detailing: 2000,
};

export default function WashEntry() {
  const [plate, setPlate] = useState("");
  const [model, setModel] = useState("");
  const [service, setService] = useState("Normal Wash");
  const [amount, setAmount] = useState("500");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paymentReference, setPaymentReference] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState("");
  const [skipPhoto, setSkipPhoto] = useState(false);
  const [photoConfirmed, setPhotoConfirmed] = useState(false);
  const [done, setDone] = useState("");
  const [lastReceipt, setLastReceipt] = useState("");
  const { addVehicle, addCashflowTx, addImageReport, getVehicles } = useStorage();

  const chooseService = (next) => {
    setService(next);
    setAmount(String(PRICES[next] || ""));
  };

  const photoKey = () => `wash:${loadSession()?.username || "demo"}:${plate.trim().toUpperCase()}`;

  const onPlateChange = (value) => {
    setPlate(value);
    const key = `wash:${loadSession()?.username || "demo"}:${value.trim().toUpperCase()}`;
    const remembered = getSkipPhotoPref(key);
    setSkipPhoto(remembered);
    setPhotoConfirmed(remembered);
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return setPreview("");
    try {
      setPreview(await compressImage(file));
      setSkipPhoto(false);
      setPhotoConfirmed(true);
    } catch {
      alert("Could not read that image");
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const value = Math.abs(Number(amount) || 0);
    const cleanPlate = plate.trim().toUpperCase();
    if (!cleanPlate || !model || value <= 0) {
      alert("Number plate, model and a payment greater than zero (Ksh) are required");
      return;
    }
    if (paymentMethod !== "Cash" && !paymentReference.trim()) {
      alert(`A payment reference is required for ${paymentMethod}`);
      return;
    }

    const today = todayISO();
    const history = getVehicles();
    const isRepeatCustomer = history.some((v) => v.plate === cleanPlate);
    const duplicate = history.some(
      (v) => v.plate === cleanPlate && v.lastWash === today
    );
    if (duplicate && !window.confirm(`${cleanPlate} already has a wash today. Record another?`)) {
      return;
    }

    // Image is optional for returning customers, but confirm before skipping.
    const key = `wash:${loadSession()?.username || "demo"}:${cleanPlate}`;
    if (!preview) {
      if (isRepeatCustomer) {
        if (!skipPhoto && !photoConfirmed &&
            !window.confirm(`${cleanPlate} was washed here before. Continue without a new photo?`)) return;
        setSkipPhotoPref(key, true);
      } else if (!skipPhoto && !photoConfirmed &&
                 !window.confirm(`No photo attached for a new vehicle (${cleanPlate}). Continue anyway?`)) {
        return;
      } else if (skipPhoto) {
        setSkipPhotoPref(key, true);
      }
    } else {
      setSkipPhotoPref(key, false);
    }

    // 1️⃣ Payment received (income in Ksh) – create the transaction first
    const transactionId = addCashflowTx({
      type: "income",
      amount: value,
      description: `${service} – ${model} ${cleanPlate}`,
      category: "Wash Services",
      date: today,
      paymentMethod,
      paymentReference: paymentReference.trim(),
    });

    // 2️⃣ Vehicle / car entry, linked to the exact payment
    const vehicleId = addVehicle("admin", {
      model,
      type: model,
      plate: cleanPlate,
      color: "",
      lastWash: today,
      image: preview || null,
      payment: value,
      paymentMethod,
      paymentReference: paymentReference.trim(),
      service,
      transactionId,
    });

    // 3️⃣ Image + note report for the wash
    addImageReport(vehicleId, {
      note: note || `${service} – ${model} ${cleanPlate}`,
      imageBase64: preview || null,
    });

    setDone(`${cleanPlate} recorded – Ksh ${value.toFixed(2)} received.`);
    setLastReceipt(vehicleId);
    setPlate(""); setModel(""); setNote(""); setPreview(""); setSkipPhoto(false); setPhotoConfirmed(false);
    setPaymentMethod("Cash"); setPaymentReference("");
    setService("Normal Wash"); setAmount(String(PRICES["Normal Wash"]));
  };

  return (
    <div className="container">
      <form className="card" onSubmit={onSubmit}>
        <h2 className="page-title">🚿 Wash Entry</h2>
        <p className="alert info">
          Record a car as it enters the yard: number plate, model, photo and payment in Kenyan Shillings.
        </p>

        <label htmlFor="plate">Number Plate</label>
        <input id="plate" className="input" value={plate} onChange={(e) => onPlateChange(e.target.value)} placeholder="e.g. KCA 123A" required />

        <label htmlFor="model">Model</label>
        <input id="model" className="input" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Toyota Vitz" required />

        <label htmlFor="service">Service</label>
        <select id="service" className="input" value={service} onChange={(e) => chooseService(e.target.value)}>
          {Object.keys(PRICES).map((s) => <option key={s}>{s}</option>)}
        </select>

        <label htmlFor="amount">Payment (Ksh)</label>
        <input id="amount" className="input" type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />

        <label htmlFor="payment-method">Mode of Payment</label>
        <select id="payment-method" className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
          {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
        </select>

        <label htmlFor="payment-reference">
          Payment Reference {paymentMethod !== "Cash" ? <span style={{ color: "var(--danger)" }}>*</span> : "(optional for cash)"}
        </label>
        <input
          id="payment-reference"
          className="input"
          value={paymentReference}
          onChange={(e) => setPaymentReference(e.target.value)}
          placeholder={paymentMethod === "M-Pesa" ? "e.g. QL7X2AB9CD" : paymentMethod === "Bank" ? "e.g. TRX-889120" : "e.g. Receipt 012"}
          required={paymentMethod !== "Cash"}
        />

        <label htmlFor="wash-image">Upload Image (optional for subsequent washes)</label>
        <div style={{display:"flex", gap:".75rem", flexWrap:"wrap"}}>
          <div style={{flex:"1 1 180px"}}>
            <label htmlFor="wash-image">📁 Upload Image (optional for subsequent washes) (File)</label>
            <input id="wash-image" className="input" type="file" accept="image/*" onChange={handleFile} aria-label="wash-image (File)" />
          </div>
          <div style={{flex:"1 1 180px"}}>
            <label htmlFor="wash-image-camera">📷 Upload Image (optional for subsequent washes) (Camera)</label>
            <input id="wash-image-camera" className="input" type="file" accept="image/*" capture="environment" onChange={handleFile} aria-label="wash-image (Camera)" />
          </div>
        </div>
        {preview && <img src={preview} alt="vehicle preview" style={{ width: 110, marginTop: ".5rem", borderRadius: 10 }} />}
        <label style={{ display: "flex", alignItems: "center", gap: ".5rem", marginTop: ".5rem", fontSize: ".9rem", color: "var(--muted)" }}>
          <input type="checkbox" checked={skipPhoto} onChange={(e) => { setSkipPhoto(e.target.checked); setPhotoConfirmed(e.target.checked); if (e.target.checked) setPreview(""); }} />
          No new photo (remember for this plate on future washes)
        </label>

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
