import React, { useState } from "react";
import { useStorage } from "../contexts/StorageContext";
import { asPositive, todayISO, PAYMENT_MODES } from "../utils/finance";

const INCOME_CATEGORIES = ["Wash Services", "Other Income"];
const EXPENSE_CATEGORIES = ["Supplies", "Utilities", "Salaries", "Rent", "Maintenance", "Other"];

export default function CashFlowForm() {
  const [type, setType] = useState("income");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState("Wash Services");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paymentReference, setPaymentReference] = useState("");
  const { addCashflowTx } = useStorage();

  const chooseType = (next) => {
    setType(next);
    setCategory(next === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const value = asPositive(amount);
    if (value <= 0) return alert("Enter an amount greater than zero");
    if (paymentMethod !== "Cash" && !paymentReference.trim()) {
      return alert(`A payment reference is required for ${paymentMethod}`);
    }
    addCashflowTx({
      type, amount: value, description, date, category,
      paymentMethod, paymentReference: paymentReference.trim(),
    });
    setAmount(""); setDescription(""); setPaymentReference("");
  };

  return (
    <form className="card" onSubmit={onSubmit}>
      <h3 className="page-title">💰 Record Cash-Flow</h3>
      <div style={{ display: "flex", gap: "1rem", margin: ".5rem 0", flexWrap: "wrap" }}>
        <label style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
          <input type="radio" name="type" checked={type === "income"} onChange={() => chooseType("income")} /> Income
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
          <input type="radio" name="type" checked={type === "expense"} onChange={() => chooseType("expense")} /> Expense
        </label>
      </div>

      <label htmlFor="cf-date">Date</label>
      <input id="cf-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />

      <label htmlFor="amount">Amount (Ksh)</label>
      <input id="amount" className="input" type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />

      <label htmlFor="cf-method">Mode of Payment</label>
      <select id="cf-method" className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
        {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
      </select>

      <label htmlFor="cf-ref">Payment Reference {paymentMethod !== "Cash" ? "*" : "(optional)"}</label>
      <input id="cf-ref" className="input" value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} required={paymentMethod !== "Cash"} />

      <label htmlFor="category">Category</label>
      <select id="category" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
        {(type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>

      <label htmlFor="desc">Description</label>
      <input id="desc" className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={type === "expense" ? "e.g. Bought soap" : "e.g. Walk-in wash"} />

      <div className="form-actions">
        <button className="btn" type="submit">Save Transaction</button>
      </div>
    </form>
  );
}
