import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { compressImage } from "../utils/image";
import { previewCleaningFee, previewPickupFee } from "../utils/carpet";
import { getSkipPhotoPref, setSkipPhotoPref } from "../utils/photoPrefs";
import { createCarpetJob, getCarpetOptions, getCarpetSettings } from "../utils/carpetFirebase";
import { useAuth } from "../contexts/AuthContext";

export default function CarpetBook() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(null);
  const [options, setOptions] = useState({ type: ["Area Rug", "Persian Rug", "Carpet", "Runner", "Floor Mat"], make: ["Handmade", "Machine-made", "Wool", "Synthetic", "Cotton"] });
  const [customType, setCustomType] = useState("");
  const [customMake, setCustomMake] = useState("");
  const [form, setForm] = useState({
    ownerName: "", ownerPhone: "", ownerEmail: "",
    carpetType: "Area Rug", carpetMake: "Handmade",
    lengthM: "", widthM: "", areaSqm: "", notes: "",
    deliveryMethod: "dropoff", pickupAddress: "", pickupLat: "", pickupLng: "",
    paymentMethod: "Cash", paymentReference: "",
  });
  const [image, setImage] = useState(null);
  const [skipPhoto, setSkipPhoto] = useState(false);
  const [photoConfirmed, setPhotoConfirmed] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [job, setJob] = useState(null);

  const set = (k, v) => setForm((f) => {
    const next = { ...f, [k]: v };
    if (k === "carpetType" || k === "carpetMake") {
      const key = `carpet:${user?.uid || "demo"}:${next.carpetType}:${next.carpetMake}`;
      const remembered = getSkipPhotoPref(key);
      setSkipPhoto(remembered);
      setPhotoConfirmed(remembered);
    }
    return next;
  });

  useEffect(() => {
    getCarpetSettings().then(setSettings).catch(() => {});
    getCarpetOptions().then((d) => setOptions(d.options)).catch(() => {});
  }, []);

  const areaSqm = form.lengthM && form.widthM
    ? Math.round(Number(form.lengthM) * Number(form.widthM) * 100) / 100
    : Number(form.areaSqm || 0);
  const stdFee = previewCleaningFee(settings, areaSqm);
  const pickupPreview = previewPickupFee(
    settings,
    form.deliveryMethod === "pickup" ? Number(form.pickupLat) || null : null,
    form.deliveryMethod === "pickup" ? Number(form.pickupLng) || null : null
  );
  const estTotal = stdFee + (pickupPreview?.pickupFee || 0);
  const pickupMissingCoords = form.deliveryMethod === "pickup" && (!form.pickupLat || !form.pickupLng);
  const pickupOutsideRadius = form.deliveryMethod === "pickup" && pickupPreview?.exceeded;

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setImage(await compressImage(file));
      setSkipPhoto(false);
      setPhotoConfirmed(true);
    } catch { setError("Could not read image"); }
  };

  const captureLocation = () => {
    setError("");
    if (!navigator.geolocation) return setError("Geolocation is not supported by this browser");
    navigator.geolocation.getCurrentPosition(
      (pos) => setForm((f) => ({ ...f, pickupLat: pos.coords.latitude.toFixed(6), pickupLng: pos.coords.longitude.toFixed(6) })),
      () => setError("Location permission denied. Enter coordinates manually."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(""); setStatus(""); setJob(null);
    if (areaSqm <= 0) return setError("Enter carpet length & width (or area in square meters).");
    if (form.deliveryMethod === "pickup") {
      if (settings?.washLat == null || settings?.washLng == null) return setError("Yard coordinates are not set. Ask admin to set carpet pickup location in settings.");
      if (pickupMissingCoords) return setError("Pickup location is required. Use your location or enter coordinates.");
      if (pickupOutsideRadius) return setError(`Pickup location is outside the service radius (${settings.maxRadiusKm} km).`);
    }

    const type = form.carpetType === "__other__" ? customType.trim() : form.carpetType;
    const make = form.carpetMake === "__other__" ? customMake.trim() : form.carpetMake;
    const key = `carpet:${user?.uid || "demo"}:${type}:${make}`;
    if (!image) {
      if (!skipPhoto && !photoConfirmed &&
          !window.confirm("No photo attached for this carpet. Continue without a photo?")) return;
      setSkipPhotoPref(key, true);
    } else {
      setSkipPhotoPref(key, false);
    }

    setBusy(true);
    try {
      const data = await createCarpetJob({
        ...form,
        carpetType: type,
        carpetMake: make,
        lengthM: form.lengthM === "" ? null : Number(form.lengthM),
        widthM: form.widthM === "" ? null : Number(form.widthM),
        areaSqm,
        pickupLat: form.deliveryMethod === "pickup" ? Number(form.pickupLat) : null,
        pickupLng: form.deliveryMethod === "pickup" ? Number(form.pickupLng) : null,
        image,
      });
      setJob(data);
      setStatus("Carpet booking submitted successfully.");
    } catch (err) {
      setError(err.message || "Failed to book carpet");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">Book a Carpet Cleaning</h2>
        <p className="alert info">Upload a photo, choose type/make and size in square meters. The standard fee is computed from the admin preset per-square-meter rate.</p>
        {settings && (
          <p style={{ color: "var(--muted)", fontSize: ".9rem" }}>
            Yard: <strong>{settings.washName}</strong> · Pickup: <strong>Ksh {Number(settings.feePerKm).toFixed(2)}/KM</strong> + base Ksh {Number(settings.baseFee).toFixed(2)} · Cleaning: <strong>Ksh {Number(settings.feePerSqm).toFixed(2)}/m²</strong>
            {settings.washLat == null && " · Admin has not set yard coordinates yet (distance cannot be calculated)."}
          </p>
        )}
        {status && <p className="alert success">{status}</p>}
        {error && <p className="alert error">{error}</p>}
        {job && (
          <p className="alert info">
            Reference <strong>{job.id}</strong> · {job.areaSqm} m² × Ksh {settings?.feePerSqm} = <strong>Ksh {Number(job.stdCleaningFee || 0).toFixed(2)}</strong>
            {job.deliveryMethod === "pickup" && ` + pickup Ksh ${Number(job.pickupFee || 0).toFixed(2)} (${Number(job.distanceKm || 0)} KM)`}
            {" "}· Total <strong>Ksh {Number(job.totalFee || 0).toFixed(2)}</strong>
          </p>
        )}

        <form onSubmit={onSubmit}>
          <label htmlFor="c-image">Carpet Photo (optional for repeat bookings)</label>
          <div style={{display:"flex", gap:".75rem", flexWrap:"wrap"}}>
          <div style={{flex:"1 1 180px"}}>
            <label htmlFor="c-image">📁 Carpet Photo (optional for repeat bookings) (File)</label>
            <input id="c-image" className="input" type="file" accept="image/*" onChange={handleFile} aria-label="c-image (File)" />
          </div>
          <div style={{flex:"1 1 180px"}}>
            <label htmlFor="c-image-camera">📷 Carpet Photo (optional for repeat bookings) (Camera)</label>
            <input id="c-image-camera" className="input" type="file" accept="image/*" capture="environment" onChange={handleFile} aria-label="c-image (Camera)" />
          </div>
        </div>
          {image && <img src={image} alt="Carpet preview" style={{ maxWidth: 180, borderRadius: 8, marginTop: ".5rem" }} />}
          <label style={{ display: "flex", alignItems: "center", gap: ".5rem", marginTop: ".5rem", fontSize: ".9rem", color: "var(--muted)" }}>
            <input type="checkbox" checked={skipPhoto} onChange={(e) => { setSkipPhoto(e.target.checked); setPhotoConfirmed(e.target.checked); if (e.target.checked) setImage(null); }} />
            No new photo (remember for this carpet type/make on future bookings)
          </label>

          <label htmlFor="c-type">Carpet Type</label>
          <select id="c-type" className="input" value={form.carpetType} onChange={(e) => set("carpetType", e.target.value)}>
            {(options.type || []).map((t) => <option key={t} value={t}>{t}</option>)}
            <option value="__other__">Other (specify)</option>
          </select>
          {form.carpetType === "__other__" && <input className="input" placeholder="Enter carpet type" value={customType} onChange={(e) => setCustomType(e.target.value)} required />}

          <label htmlFor="c-make">Make / Material</label>
          <select id="c-make" className="input" value={form.carpetMake} onChange={(e) => set("carpetMake", e.target.value)}>
            {(options.make || []).map((m) => <option key={m} value={m}>{m}</option>)}
            <option value="__other__">Other (specify)</option>
          </select>
          {form.carpetMake === "__other__" && <input className="input" placeholder="Enter make / material" value={customMake} onChange={(e) => setCustomMake(e.target.value)} required />}

          <label htmlFor="c-len">Length (meters)</label>
          <input id="c-len" className="input" type="number" min="0.1" step="0.01" value={form.lengthM} onChange={(e) => set("lengthM", e.target.value)} />
          <label htmlFor="c-wid">Width (meters)</label>
          <input id="c-wid" className="input" type="number" min="0.1" step="0.01" value={form.widthM} onChange={(e) => set("widthM", e.target.value)} />
          <label htmlFor="c-area">Or Area (square meters)</label>
          <input id="c-area" className="input" type="number" min="0.1" step="0.01" value={form.areaSqm} onChange={(e) => set("areaSqm", e.target.value)} disabled={Boolean(form.lengthM && form.widthM)} />
          {areaSqm > 0 && (
            <p className="alert info">
              Area: <strong>{areaSqm} m²</strong> · Standard cleaning fee: <strong>Ksh {stdFee.toFixed(2)}</strong>
              {pickupPreview && ` · Pickup distance: ${pickupPreview.distanceKm} km · Pickup fee: Ksh ${pickupPreview.pickupFee.toFixed(2)}`}
              {" "}· Estimated total: <strong>Ksh {estTotal.toFixed(2)}</strong>
              {pickupOutsideRadius && <span style={{ color: "var(--danger)", display: "block" }}>Outside service radius ({settings?.maxRadiusKm} km).</span>}
            </p>
          )}

          <label htmlFor="c-delivery">Delivery Method</label>
          <select id="c-delivery" className="input" value={form.deliveryMethod} onChange={(e) => set("deliveryMethod", e.target.value)}>
            <option value="dropoff">I will personally drop it at the wash area</option>
            <option value="pickup">Pick it up from my location (fee per KM)</option>
          </select>

          {form.deliveryMethod === "pickup" && (
            <>
              <label htmlFor="c-addr">Pickup Address / Landmark</label>
              <input id="c-addr" className="input" value={form.pickupAddress} onChange={(e) => set("pickupAddress", e.target.value)} required />
              <div className="form-actions">
                <button type="button" className="btn secondary" onClick={captureLocation}>Use my location</button>
              </div>
              <p style={{ color: "var(--muted)", fontSize: ".85rem" }}>Distance is calculated from the yard coordinates to your pickup coordinates (straight-line).</p>
              <label htmlFor="c-lat">Pickup Latitude</label>
              <input id="c-lat" className="input" type="number" step="any" value={form.pickupLat} onChange={(e) => set("pickupLat", e.target.value)} required />
              <label htmlFor="c-lng">Pickup Longitude</label>
              <input id="c-lng" className="input" type="number" step="any" value={form.pickupLng} onChange={(e) => set("pickupLng", e.target.value)} required />
            </>
          )}

          <label htmlFor="c-name">Your Name</label>
          <input id="c-name" className="input" value={form.ownerName} onChange={(e) => set("ownerName", e.target.value)} required />
          <label htmlFor="c-phone">Phone (SMS / WhatsApp)</label>
          <input id="c-phone" className="input" value={form.ownerPhone} onChange={(e) => set("ownerPhone", e.target.value)} placeholder="e.g. 0712345678" required />
          <label htmlFor="c-email">Email</label>
          <input id="c-email" className="input" type="email" value={form.ownerEmail} onChange={(e) => set("ownerEmail", e.target.value)} required />
          <label htmlFor="c-method">Mode of Payment</label>
          <select id="c-method" className="input" value={form.paymentMethod} onChange={(e) => set("paymentMethod", e.target.value)}>
            <option>Cash</option><option>M-Pesa</option><option>Bank</option>
          </select>
          <label htmlFor="c-ref">Payment Reference</label>
          <input id="c-ref" className="input" value={form.paymentReference} onChange={(e) => set("paymentReference", e.target.value)} />
          <label htmlFor="c-notes">Notes (optional)</label>
          <textarea id="c-notes" className="textarea" value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />

          <div className="form-actions">
            <button className="btn" type="submit" disabled={busy}>{busy ? "Submitting..." : "Submit Booking"}</button>
          </div>
        </form>
      </section>
      <p style={{ textAlign: "right" }}><Link to="/carpet/my">View My Carpets</Link></p>
    </div>
  );
}
