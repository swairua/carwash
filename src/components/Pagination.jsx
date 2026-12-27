import React from "react";

export default function Pagination({ page, totalPages, onPageChange, pageSize, onPageSizeChange, totalItems }) {
  if (totalItems <= 0) return null;
  const canPrev = page > 1;
  const canNext = page < totalPages;
  return (
    <div style={{ display: "flex", gap: ".5rem", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", marginTop: "1rem" }}>
      <div style={{ color: "var(--muted)", fontSize: ".85rem" }}>
        Showing page {page} of {Math.max(1, totalPages)} ({totalItems} items)
      </div>
      <div style={{ display: "flex", gap: ".4rem", alignItems: "center", flexWrap: "wrap" }}>
        {onPageSizeChange && (
          <label style={{ fontSize: ".85rem", color: "var(--muted)" }}>
            Rows
            <select className="input" style={{ width: "auto", marginLeft: ".35rem", padding: ".3rem .4rem" }} value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))}>
              {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}
        <button className="btn small secondary" disabled={!canPrev} onClick={() => onPageChange(1)}>«</button>
        <button className="btn small secondary" disabled={!canPrev} onClick={() => onPageChange(page - 1)}>Prev</button>
        <button className="btn small secondary" disabled={!canNext} onClick={() => onPageChange(page + 1)}>Next</button>
        <button className="btn small secondary" disabled={!canNext} onClick={() => onPageChange(totalPages)}>»</button>
      </div>
    </div>
  );
}
