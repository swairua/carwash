export const STORAGE_KEY = "carwash-demo";

export function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : {
    users: {},
    vehicles: {},
    cashflow: { transactions: [] },
    imagesReports: {}
  };
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state, null, 2));
}

export function generateId() {
  return Math.random().toString(36).substr(2, 9);
}