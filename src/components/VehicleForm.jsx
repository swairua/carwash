import React, { useState } from "react";
import { useStorage } from "../contexts/StorageContext";
import { compressImage } from "../utils/image";
import { PAYMENT_MODES } from "../utils/finance";

export default function VehicleForm() {
  const [model, setModel] = useState("");
  const [plate, setPlate] = useState("");
  const [color, setColor] = useState("");
  const [lastWash, setLastWash] = useState("");
  const [payment, setPayment] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paymentReference, setPaymentReference] = useState("");
  const [preview, setPreview] = useState("");
  const { addVehicle } = useStorage();

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return setPreview("");
    try {
      setPreview(await compressImage(file));
    } catch {
      alert("Could not read that image");
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (!model || !plate) return alert("Model and plate are required");
    if (paymentMethod !== "Cash" && !paymentReference.trim()) {
      return alert(`A payment reference is required for ${paymentMethod}`);
    }
    addVehicle("admin", {
      model,
      type: model,
      plate: plate.toUpperCase(),
      color,
      lastWash,
      image: preview || null,
      payment: Number(payment) || 0,
      paymentMethod,
      paymentReference: paymentReference.trim(),
      service: "Normal Wash",
    });
    setModel(""); setPlate(""); setColor(""); setLastWash(""); setPayment("");
    setPaymentMethod("Cash"); setPaymentReference(""); setPreview("");
  };

  return (
    <form className="card" onSubmit={onSubmit}>
      <h3 className="page-title">➕ Add Vehicle</h3>
      <label htmlFor="vmodel">Model</label>
      <input id="vmodel" className="input" value={model} onChange={(e) => setModel(e.target.value)} required />
      <label htmlFor="vplate">Number Plate</label>
      <input id="vplate" className="input" value={plate} onChange={(e) => setPlate(e.target.value)} required />
      <label htmlFor="vcolor">Color</label>
      <input id="vcolor" className="input" value={color} onChange={(e) => setColor(e.target.value)} />
      <label htmlFor="vdate">Last Wash</label>
      <input id="vdate" className="input" type="date" value={lastWash} onChange={(e) => setLastWash(e.target.value)} />
      <label htmlFor="vpay">Payment (Ksh)</label>
      <input id="vpay" className="input" type="number" step="0.01" value={payment} onChange={(e) => setPayment(e.target.value)} />
      <label htmlFor="vmethod">Mode of Payment</label>
      <select id="vmethod" className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
        {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
      </select>
      <label htmlFor="vref">Payment Reference {paymentMethod !== "Cash" ? "*" : "(optional)"}</label>
      <input id="vref" className="input" value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} required={paymentMethod !== "Cash"} />
      <label htmlFor="vfile">Image</label>
      <div style={{display:"flex", gap:".75rem", flexWrap:"wrap"}}>
          <div style={{flex:"1 1 180px"}}>
            <label htmlFor="vfile">📁 Image (File)</label>
            <input id="vfile" className="input" type="file" accept="image/*" onChange={handleFile} aria-label="vfile (File)" />
          </div>
          <div style={{flex:"1 1 180px"}}>
            <label htmlFor="vfile-camera">📷 Image (Camera)</label>
            <input id="vfile-camera" className="input" type="file" accept="image/*" capture="environment" onChange={handleFile} aria-label="vfile (Camera)" />
          </div>
        </div>
      {preview && <img src={preview} alt="preview" style={{ width: 80, marginTop: ".5rem", borderRadius: 8 }} />}
      <div className="form-actions">
        <button className="btn" type="submit">Save Vehicle</button>
      </div>
    </form>
  );
}
