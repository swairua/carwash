import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { addCarpetOption, deleteCarpetOption, getCarpetOptions, getCarpetSettings, saveCarpetSettings } from "../utils/carpetFirebase";

export default function CarpetSettings() {
  const [settings, setSettings] = useState({
    washName: "CarWash Yard", washAddress: "", washLat: "", washLng: "",
    feePerKm: 50, feePerSqm: 120, baseFee: 100, minFee: 100, maxRadiusKm: 100,
    emailEnabled: true, smsEnabled: true, whatsappEnabled: true, dryRun: true,
    whatsappBusinessPhone: "254108316608",
  });
  const [options, setOptions] = useState({ type: [], make: [] });
  const [optionItems, setOptionItems] = useState([]);
  const [newOpt, setNewOpt] = useState({ kind: "type", label: "" });
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadOptions = () => getCarpetOptions().then((d) => { setOptions(d.options); setOptionItems(d.items || []); }).catch(() => {});

  useEffect(() => {
    getCarpetSettings().then((d) => { if (d) setSettings({ ...d, washLat: d.washLat ?? "", washLng: d.washLng ?? "" }); }).catch(() => {});
    loadOptions();
  }, []);

  const set = (k, v) => setSettings((s) => ({ ...s, [k]: v }));

  const useMyLocation = () => {
    if (!navigator.geolocation) return setError("Geolocation unsupported");
    navigator.geolocation.getCurrentPosition(
      (pos) => { set("washLat", pos.coords.latitude.toFixed(6)); set("washLng", pos.coords.longitude.toFixed(6)); setError(""); },
      () => setError("Location permission denied. Enter coordinates manually."),
      { enableHighAccuracy: true }
    );
  };

  const save = async (e) => {
    e.preventDefault();
    setStatus(""); setError(""); setBusy(true);
    try {
      const d = await saveCarpetSettings({
        ...settings,
        washLat: settings.washLat === "" ? null : Number(settings.washLat),
        washLng: settings.washLng === "" ? null : Number(settings.washLng),
        feePerKm: Number(settings.feePerKm), feePerSqm: Number(settings.feePerSqm),
        baseFee: Number(settings.baseFee), minFee: Number(settings.minFee), maxRadiusKm: Number(settings.maxRadiusKm),
      });
      setSettings({ ...d, washLat: d.washLat ?? "", washLng: d.washLng ?? "" });
      setStatus("Settings saved.");
    } catch (err) { setError(err.message || "Save failed"); }
    finally { setBusy(false); }
  };

  const addOption = async (e) => {
    e.preventDefault();
    setError(""); setStatus("");
    if (!newOpt.label.trim()) return;
    try {
      const d = await addCarpetOption(newOpt);
      setOptions(d.options); setOptionItems(d.items || []); setNewOpt((o) => ({ ...o, label: "" }));
      setStatus("Option added.");
    } catch (err) { setError(err.message || "Could not add option"); }
  };

  const removeOption = async (id) => {
    setError(""); setStatus("");
    try {
      const d = await deleteCarpetOption(id);
      setOptions(d.options); setOptionItems(d.items || []);
      setStatus("Option removed.");
    } catch (err) { setError(err.message || "Could not remove option"); }
  };

  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">Carpet Settings</h2>
        <p className="alert info">Set the fixed wash area location, pickup fee per KM, and standard cleaning fee per square meter. (Saved in Firebase)</p>
        {status && <p className="alert success">{status}</p>}
        {error && <p className="alert error">{error}</p>}
        <form onSubmit={save}>
          <label htmlFor="cs-name">Wash Area Name</label>
          <input id="cs-name" className="input" value={settings.washName} onChange={(e) => set("washName", e.target.value)} required />
          <label htmlFor="cs-addr">Wash Area Address (included in notifications)</label>
          <input id="cs-addr" className="input" value={settings.washAddress} onChange={(e) => set("washAddress", e.target.value)} />
          <div className="form-actions">
            <button type="button" className="btn secondary" onClick={useMyLocation}>Use my location as wash area</button>
          </div>
          <label htmlFor="cs-lat">Wash Latitude</label>
          <input id="cs-lat" className="input" type="number" step="any" value={settings.washLat} onChange={(e) => set("washLat", e.target.value)} />
          <label htmlFor="cs-lng">Wash Longitude</label>
          <input id="cs-lng" className="input" type="number" step="any" value={settings.washLng} onChange={(e) => set("washLng", e.target.value)} />

          <h3>Preset Fees</h3>
          <label htmlFor="cs-sqm">Standard Cleaning Fee per Square Meter (Ksh/m²)</label>
          <input id="cs-sqm" className="input" type="number" min="0" step="0.01" value={settings.feePerSqm} onChange={(e) => set("feePerSqm", e.target.value)} required />
          <label htmlFor="cs-km">Pickup Fee per KM (Ksh)</label>
          <input id="cs-km" className="input" type="number" min="0" step="0.01" value={settings.feePerKm} onChange={(e) => set("feePerKm", e.target.value)} required />
          <label htmlFor="cs-base">Base Pickup Fee (Ksh)</label>
          <input id="cs-base" className="input" type="number" min="0" step="0.01" value={settings.baseFee} onChange={(e) => set("baseFee", e.target.value)} required />
          <label htmlFor="cs-min">Minimum Pickup Fee (Ksh)</label>
          <input id="cs-min" className="input" type="number" min="0" step="0.01" value={settings.minFee} onChange={(e) => set("minFee", e.target.value)} required />
          <label htmlFor="cs-radius">Maximum Pickup Radius (KM)</label>
          <input id="cs-radius" className="input" type="number" min="1" step="0.1" value={settings.maxRadiusKm} onChange={(e) => set("maxRadiusKm", e.target.value)} required />
          <p className="alert info">
            Pickup fee: <strong>max(min_fee, base_fee + ceil(distance_km) × fee_per_km)</strong><br />
            Cleaning fee: <strong>area_m² × fee_per_sqm</strong> (owner may correct type/make/area; fee recomputes automatically)
          </p>

          <h3>Notifications</h3>
          <label htmlFor="cs-wa-business">WhatsApp Business Number (E.164, digits only)</label>
          <input id="cs-wa-business" className="input" value={settings.whatsappBusinessPhone || ""} onChange={(e) => set("whatsappBusinessPhone", e.target.value)} placeholder="254108316608" />
          <label><input type="checkbox" checked={!!settings.dryRun} onChange={(e) => set("dryRun", e.target.checked)} /> Dry-run mode (record notifications in Firebase; no external SMS/WhatsApp gateway configured)</label><br />
          <label><input type="checkbox" checked={!!settings.emailEnabled} onChange={(e) => set("emailEnabled", e.target.checked)} /> Email enabled</label><br />
          <label><input type="checkbox" checked={!!settings.smsEnabled} onChange={(e) => set("smsEnabled", e.target.checked)} /> SMS enabled</label><br />
          <label><input type="checkbox" checked={!!settings.whatsappEnabled} onChange={(e) => set("whatsappEnabled", e.target.checked)} /> WhatsApp enabled</label>

          <div className="form-actions"><button className="btn" type="submit" disabled={busy}>{busy ? "Saving..." : "Save Settings"}</button></div>
        </form>
      </section>

      <section className="card">
        <h3 className="page-title">Selectable Carpet Types & Makes</h3>
        <p style={{ color: "var(--muted)" }}>Owners choose from these lists (or enter "Other") and can later correct wrongly entered details.</p>
        {["type", "make"].map((kind) => (
          <div key={kind} style={{ marginBottom: "1rem" }}>
            <strong style={{ textTransform: "capitalize" }}>{kind}</strong>
            <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap", marginTop: ".4rem" }}>
              {(optionItems.filter((o) => o.kind === kind)).map((o) => (
                <span key={o.id} className="badge" style={{ padding: ".35rem .6rem" }}>
                  {o.label}
                  <button type="button" style={{ border: "none", background: "none", cursor: "pointer", marginLeft: ".35rem" }} onClick={() => removeOption(o.id)} title="Remove">×</button>
                </span>
              ))}
            </div>
          </div>
        ))}
        <form onSubmit={addOption} style={{ display: "flex", gap: ".5rem", flexWrap: "wrap", alignItems: "end" }}>
          <div>
            <label htmlFor="opt-kind">List</label>
            <select id="opt-kind" className="input" value={newOpt.kind} onChange={(e) => setNewOpt((o) => ({ ...o, kind: e.target.value }))}>
              <option value="type">Carpet Type</option><option value="make">Make / Material</option>
            </select>
          </div>
          <div style={{ flex: "1 1 180px" }}>
            <label htmlFor="opt-label">New option</label>
            <input id="opt-label" className="input" value={newOpt.label} onChange={(e) => setNewOpt((o) => ({ ...o, label: e.target.value }))} required />
          </div>
          <button className="btn small" type="submit">Add option</button>
        </form>
      </section>

      <p style={{ textAlign: "right" }}><Link to="/carpet/jobs">Carpet Jobs</Link></p>
    </div>
  );
}
