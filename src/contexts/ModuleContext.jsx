import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "./AuthContext";
import { ACTIVE_MODULES, isModuleEnabled, MODULE_LABELS } from "../utils/modules";

const ModuleContext = createContext();
const MODULE_KEY = "carwash-active-module";

const demoModuleForEmail = (email) => {
  const e = String(email || "").toLowerCase();
  if (e === "carwash@carwash.com") return ACTIVE_MODULES.CARWASH;
  if (e === "carpet@carwash.com") return ACTIVE_MODULES.CARPET;
  return null;
};

export const ModuleProvider = ({ children }) => {
  const { user } = useAuth() || {};
  const [activeModule, setActiveModule] = useState(() => localStorage.getItem(MODULE_KEY) || ACTIVE_MODULES.BOTH);
  const [activeTenantId, setActiveTenantIdState] = useState(null);
  const [loading, setLoading] = useState(false);

  const setActiveTenantId = (id) => {
    setActiveTenantIdState(id || null);
  };

  const refresh = useCallback(async () => {
    if (!user?.uid) {
      setActiveModule(ACTIVE_MODULES.BOTH);
      return;
    }
    setLoading(true);
    try {
      const demoMod = demoModuleForEmail(user.email);
      if (demoMod) {
        setActiveModule(demoMod);
        localStorage.setItem(MODULE_KEY, demoMod);
        return;
      }
      if (user.activeModule) {
        setActiveModule(user.activeModule);
        localStorage.setItem(MODULE_KEY, user.activeModule);
        return;
      }
      const snap = await Promise.race([getDoc(doc(db, "users", user.uid)), new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),4000))]);
      const data = snap.exists() ? (snap.data() || {}) : {};
      const mod = data.activeModule || (data.tenant?.activeModule) || ACTIVE_MODULES.BOTH;
      setActiveModule(mod);
      localStorage.setItem(MODULE_KEY, mod);
    } catch {
      const demoMod = demoModuleForEmail(user?.email);
      if (demoMod) setActiveModule(demoMod);
    } finally { setLoading(false); }
  }, [user?.uid, user?.activeModule, user?.email]);

  useEffect(() => { refresh(); }, [refresh]);

  const switchModule = async (module) => {
    setActiveModule(module);
    localStorage.setItem(MODULE_KEY, module);
    return module;
  };

  return (
    <ModuleContext.Provider value={{
      activeModule,
      activeTenantId,
      setActiveTenantId,
      loading,
      refresh,
      switchModule,
      moduleLabel: MODULE_LABELS[activeModule] || MODULE_LABELS[ACTIVE_MODULES.BOTH],
      canUsePath: (path) => isModuleEnabled(activeModule, path),
    }}>
      {children}
    </ModuleContext.Provider>
  );
};

export const useModules = () => useContext(ModuleContext);
