import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { STATUS_LABELS } from "../utils/carpet";
import { getCarpetOptions, listCarpetJobs, updateCarpetJob } from "../utils/carpetFirebase";
import Pagination from "./Pagination";

export default function CarpetMy() {
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState({ type: [], make: [] });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(null);
  const [edit, setEdit] = useState({});

  const load = async (p = 1, l = pageSize) => {
    setLoading(true); setError("");
    try {
      const d = await listCarpetJobs({ mine: true, page: p, limitCount: l });
      setItems(d.items || []); setTotal(d.total || 0); setTotalPages(d.totalPages || 1); setPage(d.page || p);
    } catch (e) { setError(e.message || "Failed to load carpets"); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    load(1, pageSize);
    getCarpetOptions().then((d) => setOptions(d.options)).catch(() => {});
    /* eslint-disable-next-line */
  }, [pageSize]);

  const startEdit = (j) => {
    setMessage(""); setError("");
    setEditing(j.id);
    setEdit({
      carpetType: j.carpetType, carpetMake: j.carpetMake || "",
      lengthM: j.lengthM ?? "", widthM: j.widthM ?? "", areaSqm: j.areaSqm,
      notes: j.notes || "",
    });
  };

  const saveEdit = async (id) => {
    setError(""); setMessage("");
    try {
      const d = await updateCarpetJob({
        id, ownerEdit: true, ...edit,
        lengthM: edit.lengthM === "" ? null : Number(edit.lengthM),
        widthM: edit.widthM === "" ? null : Number(edit.widthM),
        areaSqm: Number(edit.areaSqm),
      });
      setEditing(null);
      setMessage(`Details corrected. New area ${d.job.areaSqm} m², standard fee Ksh ${Number(d.job.stdCleaningFee||0).toFixed(2)}, total Ksh ${Number(d.job.totalFee||0).toFixed(2)}.`);
      load(page, pageSize);
    } catch (e) { setError(e.message || "Could not update details"); }
  };

  return (
    <div className="container">
      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
          <h2 className="page-title">My Carpets</h2>
          <div style={{ display: "flex", gap: ".5rem" }}>
            <Link className="btn small secondary" to="/carpet/inbox">Inbox</Link>
            <Link className="btn small" to="/carpet/book">Book a Carpet</Link>
          </div>
        </div>
        {message && <p className="alert success">{message}</p>}
        {error && <p className="alert error">{error}</p>}
        {items.length === 0 && !loading ? (
          <p>No carpet bookings yet.</p>
        ) : (
          <ul className="item-list">
            {items.map((j) => (
              <li key={j.id}>
                {j.image && <img className="thumb" src={j.image} alt="carpet" />}
                <div className="grow">
                  <strong>{j.carpetType}</strong>{j.carpetMake ? ` · ${j.carpetMake}` : ""}<br />
                  <span className="badge">{STATUS_LABELS[j.status] || j.status}</span><br />
                  <span style={{ color: "var(--muted)" }}>
                    {j.areaSqm} m² · Standard fee Ksh {Number(j.stdCleaningFee || 0).toFixed(2)}
                    {j.deliveryMethod === "pickup" ? ` · Pickup ${j.distanceKm ?? 0} KM (Ksh ${Number(j.pickupFee || 0).toFixed(2)})` : " · Drop-off"}
                    {" · Total Ksh "}{Number(j.totalFee || 0).toFixed(2)}
                  </span>
                  <br />
                  <small style={{ color: "var(--muted)" }}>Ref: {j.id} · {j.createdAt}</small>
                  {["requested", "picked_up"].includes(j.status) && editing !== j.id && (
                    <div style={{ marginTop: ".5rem" }}>
                      <button className="btn small secondary" onClick={() => startEdit(j)}>Correct details</button>
                    </div>
                  )}

                  {editing === j.id && (
                    <div style={{ marginTop: ".75rem", padding: ".75rem", border: "1px solid var(--border)", borderRadius: 8 }}>
                      <strong>Correct wrongly entered details</strong>
                      <label>Carpet Type</label>
                      <select className="input" value={options.type.includes(edit.carpetType) ? edit.carpetType : "__other__"} onChange={(e) => setEdit((x) => ({ ...x, carpetType: e.target.value === "__other__" ? edit.carpetType : e.target.value }))}>
                        {(options.type || []).map((t) => <option key={t} value={t}>{t}</option>)}
                        {!options.type.includes(edit.carpetType) && <option value="__other__">{edit.carpetType || "Custom"}</option>}
                      </select>
                      <label>Make / Material</label>
                      <select className="input" value={options.make.includes(edit.carpetMake) ? edit.carpetMake : "__other__"} onChange={(e) => setEdit((x) => ({ ...x, carpetMake: e.target.value === "__other__" ? x.carpetMake : e.target.value }))}>
                        {(options.make || []).map((m) => <option key={m} value={m}>{m}</option>)}
                        {!options.make.includes(edit.carpetMake) && <option value="__other__">{edit.carpetMake || "Custom"}</option>}
                      </select>
                      <label>Length (m)</label>
                      <input className="input" type="number" min="0.1" step="0.01" value={edit.lengthM} onChange={(e) => setEdit((x) => ({ ...x, lengthM: e.target.value }))} />
                      <label>Width (m)</label>
                      <input className="input" type="number" min="0.1" step="0.01" value={edit.widthM} onChange={(e) => setEdit((x) => ({ ...x, widthM: e.target.value }))} />
                      <label>Or Area (m²)</label>
                      <input className="input" type="number" min="0.1" step="0.01" value={edit.areaSqm} onChange={(e) => setEdit((x) => ({ ...x, areaSqm: e.target.value }))} />
                      <div className="form-actions">
                        <button className="btn small" onClick={() => saveEdit(j.id)}>Save corrections</button>
                        <button className="btn small secondary" onClick={() => setEditing(null)}>Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} totalPages={totalPages} onPageChange={(p) => load(p, pageSize)} pageSize={pageSize} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} totalItems={total} />
      </section>
      <p style={{ textAlign: "right" }}><Link to="/carpet/inbox">My In-App Notifications</Link></p>
    </div>
  );
}
