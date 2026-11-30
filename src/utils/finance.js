export const todayISO = () => new Date().toISOString().split("T")[0];

export const PAYMENT_MODES = ["Cash", "M-Pesa", "Bank"];

export const asPositive = (amount) => Math.abs(Number(amount) || 0);

// Every transaction is stored as a positive amount with a type.
// This is the single place that decides its effect on cash flow.
export const signedAmount = (tx) =>
  tx.type === "income" ? asPositive(tx.amount) : -asPositive(tx.amount);

export const totals = (transactions = []) => {
  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + asPositive(t.amount), 0);
  const expense = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + asPositive(t.amount), 0);
  return { income, expense, net: income - expense };
};

export const groupBy = (transactions = [], key = "category") =>
  transactions.reduce((acc, tx) => {
    const name = tx[key] || "Other";
    acc[name] = (acc[name] || 0) + asPositive(tx.amount);
    return acc;
  }, {});
