import React, { useState } from "react";
import { useStorage } from "../contexts/StorageContext";

export default function VehicleForm() {
  const [type, setType] = useState("");
  const [plate, setPlate] = useState("");
  const [color, setColor] = useState("");
  const [lastWash, setLastWash] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const { addVehicle } = useStorage();

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "type") setType(value);
    else if (name === "plate") setPlate(value);
    else if (name === "color") setColor(value);
    else if (name === "lastWash") setLastWash(value);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setFile(file);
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
    if (!type || !plate) {
      alert("Type and Plate are required");
      return;
    }
    const imageUrl = preview || null;
    addVehicle("admin", { type, plate, color, lastWash, image: imageUrl });
    setType("");
    setPlate("");
    setColor("");
    setLastWash("");
    setFile(null);
    setPreview("");
  };

  return (
    <form onSubmit={onSubmit} style={{ maxWidth: "400px", margin: "auto" }}>
      <h3>➕ Add Vehicle</h3>
      <label>Type <input name="type" value={type} onChange={handleChange} required /></label><br />
      <label>Plate <input name="plate" value={plate} onChange={handleChange} required /></label><br />
      <label>Color <input name="color" value={color} onChange={handleChange} /></label><br />
      <label>Last Wash (yyyy‑mm‑dd) <input type="date" name="lastWash" value={lastWash} onChange={handleChange} /></label><br />
      <label>Thumbnail
        <input type="file" accept="image/*" onChange={handleFileChange} />
        {preview && <img src={preview} style={{ width: 80, marginLeft: "0.5rem" }} />}
      </label><br />
      <button type="submit" style={{ marginTop: "0.5rem" }}>Save Vehicle</button>
    </form>
  );
}