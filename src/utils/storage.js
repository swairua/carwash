export const STORAGE_KEY = "carwash-demo";
export const SESSION_KEY = "carwash-session";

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
    if (!parsed.updatedAt) parsed.updatedAt = 0;
    return parsed;
  }
  return {
    users: defaultUsers(),
    vehicles: {},
    cashflow: { transactions: [] },
    imagesReports: {},
    updatedAt: 0,
  };
}

export function saveState(state) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ ...state, updatedAt: Date.now() }, null, 2)
  );
}

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

export function generateId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return Math.random().toString(36).substr(2, 9);
}
