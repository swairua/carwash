export const STORAGE_KEY = "carwash-demo";

export const defaultUsers = () => ({
  admin: { password: "1234", role: "admin" },
  cashier: { password: "1000", role: "cashier" },
});

export function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    // make sure older demo data still has the default admin user
    if (!parsed.users || Object.keys(parsed.users).length === 0) {
      parsed.users = defaultUsers();
    }
    return parsed;
  }
  return {
    users: defaultUsers(),
    vehicles: {},
    cashflow: { transactions: [] },
    imagesReports: {},
  };
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state, null, 2));
}

export function generateId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return Math.random().toString(36).substr(2, 9);
}
