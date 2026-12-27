import React from "react";
import { Link } from "react-router-dom";

export default function Logs() {
  return (
    <div className="container">
      <section className="card">
        <h2 className="page-title">System Logs</h2>
        <p className="alert info">Local API logs were removed. This build uses Firebase for auth and data. Add Firestore-based audit logging if you need persistent logs.</p>
      </section>
      <p style={{ textAlign: "right" }}><Link to="/admin">Back to Admin</Link></p>
    </div>
  );
}
