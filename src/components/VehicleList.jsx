import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStorage } from "../contexts/StorageContext";
import { downloadCSV } from "../utils/export";
import Pagination from "./Pagination";

export default function VehicleList() {
  const { getVehicles, deleteVehicle } = useStorage();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const all = getVehicles();
  const q = search.trim().toLowerCase();
  const filtered = q
    ? all.filter((v) =>
        `${v.plate} ${v.model || v.type} ${v.color || ""} ${v.paymentMethod || ""} ${v.paymentReference || ""}`.toLowerCase().includes(q)
      )
    : all;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const vehicles = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  useEffect(() => { setPage(1); }, [search, pageSize]);

  const exportCsv = () =>
    downloadCSV(
      all.map((v) => ({
        Plate: v.plate,
        Model: v.model || v.type,
        Color: v.color || "",
        Service: v.service || "Normal Wash",
        PaymentKsh: Number(v.payment || 0).toFixed(2),
        PaymentMode: v.paymentMethod || "Cash",
        PaymentReference: v.paymentReference || "",
        LastWash: v.lastWash,
      })),
      "carwash-vehicles.csv"
    );

  return (
    <section className="card">
      <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <h3 className="page-title">🚗 Vehicle Registry</h3>
        <button className="btn small secondary" onClick={exportCsv}>⬇️ CSV</button>
      </div>

      <label htmlFor="veh-search">Search plate / model / colour</label>
      <input
        id="veh-search"
        className="input"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="e.g. KCA or Vitz"
      />

      {vehicles.length === 0 ? (
        <p>No vehicles match. Record a wash to add one.</p>
      ) : (
        <ul className="item-list">
          {vehicles.map((v) => (
            <li key={v.id}>
              {v.image && <img className="thumb" src={v.image} alt={v.plate} />}
              <div className="grow">
                <strong>{v.plate}</strong><br />
                <span style={{ color: "var(--muted)" }}>
                  {v.model || v.type} {v.color ? `· ${v.color}` : ""} · {v.lastWash}
                </span>
                <br />
                <span style={{ color: "var(--primary-dark)", fontWeight: 700 }}>
                  Ksh {Number(v.payment || 0).toFixed(2)} · {v.service || "Normal Wash"}
                </span>
                <br />
                <span style={{ color: "var(--muted)", fontSize: ".85rem" }}>
                  {v.paymentMethod || "Cash"}{v.paymentReference ? ` · Ref: ${v.paymentReference}` : ""}
                </span>
              </div>
              <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap" }}>
                <Link className="btn small" to={`/receipt/${v.id}`}>🧾 Receipt</Link>
                <button className="btn danger small" onClick={() => deleteVehicle(v.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} pageSize={pageSize} onPageSizeChange={setPageSize} totalItems={filtered.length} />
      <p style={{ marginTop: "1rem", textAlign: "right" }}>
        <Link to="/dashboard">↩️ Back to Dashboard</Link>
      </p>
    </section>
  );
}
