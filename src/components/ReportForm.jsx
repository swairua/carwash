import React, { useState } from "react";
import { useStorage } from "../contexts/StorageContext";

export default function ReportForm() {
  const [vehicleId, setVehicleId] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const { addImageReport, getVehicles } = useStorage();
  const vehicles = getVehicles();

  const onSubmit = (e) => {
    e.preventDefault();
    if (!vehicleId) {
      alert("Select a vehicle");
      return;
    }
    const imageUrl = preview || null;
    addImageReport(vehicleId, { note, imageBase64: imageUrl });
    setNote("");
    setFile(null);
    setPreview("");
  };

  return (
    <form onSubmit={onSubmit} style={{ maxWidth: "420px", margin: "auto" }}>
      <h3>📷 Image / Report</h3>
      <label>
        Vehicle:
        <select name="vehicleId" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} required>
          <option value="">— pick a vehicle —</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>{v.plate} ({v.type})</option>
          ))}
        </select>
      </label>
      <br />
      <label>Note <textarea name="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <br />
      <label>Thumbnail
        <input type="file" accept="image/*" onChange={(e) => {
          const file = e.target.files?.[0];
          setFile(file);
          if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => setPreview(ev.target.result);
            reader.readAsDataURL(file);
          } else { setPreview(""); }
        }} />
        {preview && <img src={preview} style={{ width: 80, marginLeft: "0.5rem" }} />}
      </label>
      <br />
      <button type="submit" style={{ marginTop: "0.5rem" }}>Add Report</button>
    </form>
  );
}