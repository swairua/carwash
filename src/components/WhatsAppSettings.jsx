import React, { useEffect, useState } from "react";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

const SETTINGS_REF = doc(db, "appSettings", "whatsapp");
export const WHATSAPP_VERIFY_TOKEN = "carwash_whatsapp_verify_2024";
export const WHATSAPP_CALLBACK_URL = "https://carwash-webhook.onrender.com/api/whatsapp_webhook";

export default function WhatsAppSettings() {
  const [token, setToken] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [businessPhone, setBusinessPhone] = useState("254108316608");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [updatedAt, setUpdatedAt] = useState("");

  useEffect(() ## Use Effect ##

  const deadline = null;
  useEffect(() => {
    getDoc(SETTINGS_REF).then((snap) => {
      const d = snap.exists() ? snap.data() : {};
      setToken(d.token || "");
      setPhoneNumberId(d.phoneNumberId || "");
      setBusinessPhone(d.businessPhone || "254108316608");
      setUpdatedAt(d.updatedAt || "");
    }).catch((e) => setError("Could not load WhatsApp settings: " + e.message));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setStatus(""); setError(""); setBusy(true);
    try {
      const payload = {
        token: token.trim(),
        phoneNumberId: phoneNumberId.trim(),
        businessPhone: String(businessPhone || "").replace(/\D/g, ""),
        verifyToken: WHATSAPP_VERIFY_TOKEN,
        callbackUrl: WHATSAPP_CALLBACK_URL,
        updatedAt: new Date().toISOString(),
        updatedBy: "super_admin",
      };
      await setDoc(SETTINGS_REF, payload, { merge: true });
      setUpdatedAt(payload.updatedAt);
      setStatus("WhatsApp Cloud API settings saved in Firebase.");
    } catch (err) {
      setError(err.message || "Save failed");
    } finally { setBusy(false); }
  };

  const resetToken = async () => {
    setStatus(""); setError("");
    try {
      await updateDoc(SETTINGS_REF, { token: "", updatedAt: new Date().toISOString(), updatedBy: "super_admin" });
      setToken("");
      setStatus("WhatsApp token cleared. Enter a new Meta token to resume delivery.");
    } catch (err) { setError(err.message || "Reset failed"); }
  };

  return (
    <section className="card">
      <h3 className="page-title">WhatsApp Cloud API (Super Admin)</h3>
      <p style={{ color: "var(--muted)", fontSize: ".9rem" }}>
        Credentials are stored in Firestore <code>appSettings/whatsapp</code>, readable only by Super Admin.
        The notification worker reads them automatically - no redeploy needed.
      </p>
      {status && <p className="alert success">{status}</p>}
      {error && <p className="alert error">{error}</p>}
      <form onSubmit={save}>
        <label htmlFor="wa-token">Meta Access Token</label>
        <input id="wa-token" className="input" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste Meta permanent/system-user token" autoComplete="off" />
        <label htmlFor="wa-phone-id">Meta Phone Number ID</label>
        <input id="wa-phone-id" className="input" value={phoneNumberId} onChange={(e) => setPhoneNumberId(e.target.value)} placeholder="Numeric Phone Number ID from Meta Business Suite" />
        <label htmlFor="wa-business">WhatsApp Business Number (E.164)</label>
        <input id="wa-business" className="input" value={businessPhone} onChange={(e) => setBusinessPhone(e.target.value)} />
        <div className="form-actions">
          <button className="btn" type="submit" disabled={busy}>{busy ? "Saving..." : "Save WhatsApp Settings"}</button>
          <button className="btn danger" type="button" onClick={resetToken} disabled={!token}>Reset Token</button>
        </div>
      </form>
      <div style={{ marginTop: "1rem", fontSize: ".9rem" }}>
        <p><strong>Meta Webhook Callback URL:</strong> <code>{WHATSAPP_CALLBACK_URL}</code></p>
        <p><strong>Verify Token:</strong> <code>{WHATSAPP_VERIFY_TOKEN}</code></p>
        {updatedAt && <p style={{ color: "var(--muted)" }}>Last updated: {updatedAt}</p>}
      </div>
    </section>
  );
}
