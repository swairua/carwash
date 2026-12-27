import React, { useState } from "react";
import { useStorage } from "../contexts/StorageContext";
import { compressImage } from "../utils/image";

export default function ReportForm() {
  const [vehicleId, setVehicleId] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState("");
  const { addImageReport, getVehicles } = useStorage();
  const vehicles = getVehicles();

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
    if (!vehicleId) return alert("Select a vehicle");
    addImageReport(vehicleId, { note, imageBase64: preview || null });
    setNote(""); setPreview("");
  };

  return (
    <form className="card" onSubmit={onSubmit}>
      <h3 className="page-title">📷 Image / Report</h3>
      <label htmlFor="vehicle">Vehicle</label>
      <select id="vehicle" className="input" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} required>
        <option value="">— pick a vehicle —</option>
        {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate} – {v.model || v.type}</option>)}
      </select>
      <label htmlFor="note">Note</label>
      <textarea id="note" className="textarea" value={note} onChange={(e) => setNote(e.target.value)} />
      <label htmlFor="report-file">Thumbnail</label>
      <div style={{display:"flex", gap:".75rem", flexWrap:"wrap"}}>
          <div style={{flex:"1 1 180px"}}>
            <label htmlFor="report-file">📁 Thumbnail (File)</label>
            <input id="report-file" className="input" type="file" accept="image/*" onChange={handleFile} aria-label="report-file (File)" />
          </div>
          <div style={{flex:"1 1 180px"}}>
            <label htmlFor="report-file-camera">📷 Thumbnail (Camera)</label>
            <input id="report-file-camera" className="input" type="file" accept="image/*" capture="environment" onChange={handleFile} aria-label="report-file (Camera)" />
          </div>
        </div>
      {preview && <img src={preview} alt="preview" style={{ width: 90, marginTop: ".5rem", borderRadius: 8 }} />}
      <div className="form-actions">
        <button className="btn" type="submit">Add Report</button>
      </div>
    </form>
  );
}
