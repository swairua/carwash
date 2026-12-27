export const ACTIVE_MODULES = {
  CARWASH: "carwash",
  CARPET: "carpet",
  BOTH: "both",
};

export const MODULE_LABELS = {
  [ACTIVE_MODULES.CARWASH]: "Car Wash",
  [ACTIVE_MODULES.CARPET]: "Carpet Cleaning",
  [ACTIVE_MODULES.BOTH]: "Both",
};

const CARWASH_PREFIXES = [
  "/carwash", "/dashboard", "/wash", "/summary", "/closing",
  "/receipt", "/vehicles", "/cashflow", "/reports",
];

const CARPET_PREFIXES = ["/carpet"];

export function moduleForPath(path) {
  const raw = String(path || "");
  const p = raw.startsWith("/") ? raw : "/" + raw;
  if (CARPET_PREFIXES.some((x) => p === x || p.startsWith(x + "/"))) return ACTIVE_MODULES.CARPET;
  if (CARWASH_PREFIXES.some((x) => p === x || p.startsWith(x + "/"))) return ACTIVE_MODULES.CARWASH;
  return null;
}

export function isModuleEnabled(activeModule, path) {
  const needed = moduleForPath(path);
  if (!needed) return true;
  return activeModule === ACTIVE_MODULES.BOTH || activeModule === needed;
}

export function enabledModules(activeModule) {
  if (activeModule === ACTIVE_MODULES.BOTH) return [ACTIVE_MODULES.CARWASH, ACTIVE_MODULES.CARPET];
  return [activeModule];
}
