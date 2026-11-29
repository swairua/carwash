import React, { useState } from "react";
import { useStorage } from "../contexts/StorageContext";

export default function CashFlowForm() {
  const [type, setType] = useState("income");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const { addCashflowTx } = useStorage();

  const onSubmit = (e) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount))) return alert("Enter a valid amount");
    addCashflowTx({ type, amount, description });
    setAmount(""); setDescription("");
  };

  return (
    <form className="card" onSubmit={onSubmit}>
      <h3 className="page-title">💰 Record Cash-Flow</h3>
      <div style={{ display: "flex", gap: "1rem", margin: ".5rem 0" }}>
        <label style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
          <input type="radio" name="type" value="income" checked={type === "income"} onChange={() => setType("income")} /> Income
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
          <input type="radio" name="type" value="expense" checked={type === "expense"} onChange={() => setType("expense")} /> Expense
        </label>
      </div>
      <label htmlFor="amount">Amount (Ksh)</label>
      <input id="amount" className="input" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
      <label htmlFor="desc">Description</label>
      <input id="desc" className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
      <div className="form-actions">
        <button className="btn" type="submit">Save Transaction</button>
      </div>
    </form>
  );
}
