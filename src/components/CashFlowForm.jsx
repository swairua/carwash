import React, { useState } from "react";
import { useStorage } from "../contexts/StorageContext";

export default function CashFlowForm() {
  const [type, setType] = useState("income");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const { addCashflowTx } = useStorage();

  const onSubmit = (e) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount))) {
      alert("Enter a valid amount");
      return;
    }
    addCashflowTx({ type, amount, description });
    setAmount("");
    setDescription("");
  };

  return (
    <form onSubmit={onSubmit} style={{ maxWidth: "350px", margin: "auto" }}>
      <h3>💰 Record Cash‑Flow</h3>
      <label>
        <input
          type="radio"
          name="type"
          value="income"
          checked={type === "income"}
          onChange={() => setType("income")}
        /> Income
      </label>
      <label>
        <input
          type="radio"
          name="type"
          value="expense"
          checked={type === "expense"}
          onChange={() => setType("expense")}
        /> Expense
      </label>
      <br />
      <label>Amount <input type="number" step="0.01" name="amount" value={amount} onChange={(e) => setAmount(e.target.value)} required /></label>
      <label>Description <input name="description" value={description} onChange={(e) => setDescription(e.target.value)} /></label>
      <button type="submit" style={{ marginTop: "0.5rem" }}>Save</button>
    </form>
  );
}