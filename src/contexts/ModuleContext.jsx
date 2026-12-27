import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, hasApi } from "../utils/api";
import { getSessionToken } from "../utils/storage";
import { ACTIVE_MODULES, isModuleEnabled, MODULE_LABELS } from "../utils/modules";

const ModuleContext = createContext();
const TENANT_KEY = "carwash-active-tenant";

export const ModuleProvider = ({ children }) => {
  const [activeModule, setActiveModule] = useState(ACTIVE_MODULES.CARWASH);
  const [activeTenantId, setActiveTenantIdState] = useState(() => Number(localStorage.getItem(TENANT_KEY) || 0) || null);
  const [loading, setLoading] = useState(false);

  const setActiveTenantId = (id) => {
    const n = Number(id) || null;
    setActiveTenantIdState(n);
    if (n) localStorage.setItem(TENANT_KEY, String(n)); else localStorage.removeItem(TENANT_KEY);
    window.dispatchEvent(new Event("carwash:auth-changed"));
  };

  const refresh = useCallback(async () => {
    if (!hasApi()) { setActiveModule(ACTIVE_MODULES.BOTH); return; }
    const token = getSessionToken();
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiFetch(`/api/modules.php?t=${Date.now()}`, { token, tenantId: activeTenantId });
      if (data.activeModule) setActiveModule(data.activeModule);
    } catch {
      // keep current module on transient failures
    } finally { setLoading(false); }
  }, [activeTenantId]);

  useEffect(() => {
    refresh();
    window.addEventListener("carwash:auth-changed", refresh);
    return () => window.removeEventListener("carwash:auth-changed", refresh);
  }, [refresh]);

  const switchModule = async (module) => {
    if (!hasApi()) { setActiveModule(module); return module; }
    const token = getSessionToken();
    const data = await apiFetch('/api/modules.php', { method: 'PUT', token, tenantId: activeTenantId, body: { activeModule: module } });
    setActiveModule(data.activeModule);
    window.dispatchEvent(new Event("carwash:auth-changed"));
    return data.activeModule;
  };

  return (
    <ModuleContext.Provider value={{
      activeModule,
      activeTenantId,
      setActiveTenantId,
      loading,
      refresh,
      switchModule,
      moduleLabel: MODULE_LABELS[activeModule],
      canUsePath: (path) => isModuleEnabled(activeModule, path),
    }}>
      {children}
    </ModuleContext.Provider>
  );
};

export const useModules = () => useContext(ModuleContext);
