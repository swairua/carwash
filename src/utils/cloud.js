const BASE = "https://mantledb.sh/v2/carwash-demo-swairua";
const CLOUD_URL = `${BASE}/state`;

export const stampOf = (value) => {
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
};

export const extractBusiness = (state) => ({
  vehicles: state.vehicles || {},
  cashflow: state.cashflow || { transactions: [] },
  imagesReports: state.imagesReports || {},
  updatedAt: state.updatedAt || Date.now(),
});

export async function fetchCloud() {
  try {
    const res = await fetch(CLOUD_URL, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function pushCloud(state) {
  const payload = extractBusiness(state);
  let res = await fetch(CLOUD_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  // If images push the entry over the free 64 KB limit, retry without them.
  if (res.status === 413) {
    const lighter = {
      ...payload,
      vehicles: Object.fromEntries(
        Object.entries(payload.vehicles).map(([id, v]) => [id, { ...v, image: null }])
      ),
      imagesReports: Object.fromEntries(
        Object.entries(payload.imagesReports).map(([id, r]) => [id, { ...r, image: null }])
      ),
    };
    res = await fetch(CLOUD_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lighter),
    });
  }
  return res.ok;
}
