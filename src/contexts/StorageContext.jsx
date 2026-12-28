import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { db } from "../firebase";
import { addDoc, collection, doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { loadState, saveState, generateId, defaultUsers } from "../utils/storage";
import { asPositive, todayISO } from "../utils/finance";

const StorageContext = createContext();
const STATE_DOC = doc(db, "appState", "carwash");

// Append historical records to dedicated collections so past transactions can be
// retrieved even after the current-state document changes.
const appendHistory = async (col, record) => {
  try {
    await addDoc(collection(db, col), { ...record, createdAt: new Date().toISOString() });
  } catch (err) {
    console.warn(`Could not record ${col} history:`, err?.message);
  }
};

const stampOf = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const extractBusiness = (remote) => ({
  vehicles: remote?.vehicles && typeof remote.vehicles === "object" ? remote.vehicles : {},
  cashflow: {
    transactions: Array.isArray(remote?.cashflow?.transactions) ? remote.cashflow.transactions : [],
  },
  imagesReports:
    remote?.imagesReports && typeof remote.imagesReports === "object" ? remote.imagesReports : {},
  accessControl: remote?.accessControl && typeof remote.accessControl === "object" ? remote.accessControl : undefined,
});

export const StorageProvider = ({ children }) => {
  const [state, setState] = useState(() => loadState());
  const [syncInfo, setSyncInfo] = useState({
    status: "idle",
    lastSynced: null,
    remoteUpdatedAt: null,
    pending: false,
    lastError: null,
  });

  const withStamp = (next) => ({ ...next, updatedAt: Date.now() });
  const cloudReady = useRef(false);
  const suppressPush = useRef(false);
  const pushTimer = useRef(null);
  const pendingPush = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const applyRemote = (remote) => {
    if (!remote) return false;
    const stamp = stampOf(remote.updatedAt) || Date.now();
    suppressPush.current = true;
    setState((s) => ({
      ...s,
      ...extractBusiness({ ...remote, updatedAt: stamp }),
      users: s.users,
      updatedAt: stamp,
    }));
    setSyncInfo((i) => ({
      ...i,
      status: "pulled",
      lastSynced: Date.now(),
      remoteUpdatedAt: stamp,
      pending: pendingPush.current,
      lastError: null,
    }));
    return true;
  };

  const isHomeOwner = () => {
    // role is managed by Firebase Auth profile in the app; no local session.
    return false;
  };

  const fetchRemote = async () => {
    if (isHomeOwner()) return null;
    const snap = await getDoc(STATE_DOC);
    return snap.exists() ? snap.data() : null;
  };

  const pushRemote = async (nextState) => {
    if (isHomeOwner()) return true;
    const payload = {
      vehicles: nextState.vehicles || {},
      cashflow: { transactions: Array.isArray(nextState.cashflow?.transactions) ? nextState.cashflow.transactions : [] },
      imagesReports: nextState.imagesReports || {},
      accessControl: nextState.accessControl || null,
      updatedAt: stampOf(nextState.updatedAt) || Date.now(),
    };
    await setDoc(STATE_DOC, payload, { merge: true });
    return true;
  };

  const markSaved = (stamp) => {
    pendingPush.current = false;
    setSyncInfo((i) => ({
      ...i,
      status: "saved",
      lastSynced: Date.now(),
      remoteUpdatedAt: stampOf(stamp),
      pending: false,
      lastError: null,
    }));
  };

  const markError = (err) => {
    setSyncInfo((i) => ({
      ...i,
      status: "error",
      pending: pendingPush.current,
      lastError: err?.message || "Sync failed",
    }));
  };

  const pullNow = async () => {
    if (isHomeOwner()) return true;
    setSyncInfo((i) => ({ ...i, status: "syncing", lastError: null }));
    try {
      const remote = await fetchRemote();
      if (!remote) { markError(new Error("No remote data")); return false; }
      return applyRemote(remote);
    } catch (err) { markError(err); return false; }
  };

  const pushNow = async () => {
    setSyncInfo((i) => ({ ...i, status: "syncing", lastError: null }));
    try {
      const snapshot = stateRef.current;
      const ok = await pushRemote(snapshot);
      if (ok) { markSaved(snapshot.updatedAt); return true; }
      pendingPush.current = true;
      markError(new Error("Push failed"));
      return false;
    } catch (err) { pendingPush.current = true; markError(err); return false; }
  };

  const syncNow = async () => {
    if (isHomeOwner()) return true;
    setSyncInfo((i) => ({ ...i, status: "syncing", lastError: null }));
    try {
      const remote = await fetchRemote();
      const remoteStamp = stampOf(remote?.updatedAt);
      const localStamp = stampOf(stateRef.current.updatedAt);
      if (remoteStamp > localStamp) return applyRemote(remote);
      return pushNow();
    } catch (err) { pendingPush.current = true; markError(err); return false; }
  };

  // Initial pull + realtime subscription (Firebase)
  useEffect(() => {
    let alive = true;
    let unsub = () => {};
    if (isHomeOwner()) {
      cloudReady.current = true;
      setSyncInfo({ status: "disabled", lastSynced: null, remoteUpdatedAt: null, pending: false, lastError: null });
      return () => { alive = false; };
    }
    let readFailed = false;
    (async () => {
      try {
        const remote = await fetchRemote();
        const localStamp = stampOf(loadState().updatedAt);
        const remoteStamp = stampOf(remote?.updatedAt);
        if (alive && remote && remoteStamp > localStamp) {
          applyRemote(remote);
        } else if (alive) {
          setSyncInfo((i) => ({
            ...i,
            status: localStamp > 0 ? "local" : "idle",
            remoteUpdatedAt: remoteStamp || i.remoteUpdatedAt,
            pending: localStamp > 0,
          }));
          if (localStamp > 0) pendingPush.current = true;
        }
      } catch (err) {
        readFailed = true;
        if (alive) {
          // Do NOT enable auto-push when remote read failed: pushing an empty local
          // state would overwrite existing historical/business data in Firestore.
          cloudReady.current = false;
          const localStamp = stampOf(loadState().updatedAt);
          pendingPush.current = localStamp > 0;
          setSyncInfo((i) => ({ ...i, status: "offline", pending: localStamp > 0, lastError: err?.message || "Offline" }));
        }
      } finally {
        if (alive && !readFailed) cloudReady.current = true;
      }
    })();

    try {
      unsub = onSnapshot(STATE_DOC, (snap) => {
        if (!alive || !snap.exists()) return;
        const remote = snap.data();
        const remoteStamp = stampOf(remote?.updatedAt);
        const localStamp = stampOf(stateRef.current.updatedAt);
        if (remoteStamp > localStamp) applyRemote(remote);
      }, (err) => {
        if (alive) setSyncInfo((i) => ({ ...i, status: "error", lastError: err?.message || "Sync failed" }));
      });
    } catch {}

    return () => { alive = false; try { unsub(); } catch {} };
  }, []);

  // Save locally + push to Firebase
  useEffect(() => {
    saveState(state);
    if (isHomeOwner()) return;
    if (!cloudReady.current) return;
    if (suppressPush.current) { suppressPush.current = false; return; }
    pendingPush.current = true;
    setSyncInfo((i) => ({ ...i, status: "pending", pending: true, lastError: null }));
    clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(async () => {
      try {
        const snapshot = stateRef.current;
        await pushRemote(snapshot);
        markSaved(snapshot.updatedAt);
      } catch (err) {
        markError(err);
      }
    }, 400);
    return () => clearTimeout(pushTimer.current);
  }, [state]);

  useEffect(() => {
    const retry = () => {
      if (isHomeOwner() || !cloudReady.current || !pendingPush.current) return;
      const snapshot = stateRef.current;
      pushRemote(snapshot).then(() => markSaved(snapshot.updatedAt)).catch(() => {});
    };
    window.addEventListener("online", retry);
    const timer = setInterval(retry, 15000);
    return () => { window.removeEventListener("online", retry); clearInterval(timer); };
  }, []);

  useEffect(() => {
    const onAuth = () => {
      if (isHomeOwner()) {
        pendingPush.current = false;
        setSyncInfo({ status: "disabled", lastSynced: null, remoteUpdatedAt: null, pending: false, lastError: null });
        return;
      }
      // Auth may resolve after StorageProvider mounts; always re-sync and enable
      // auto-push once Firestore is reachable for the signed-in user.
      syncNow().then((ok) => { if (ok) cloudReady.current = true; }).catch(() => {});
    };
    window.addEventListener("carwash:auth-changed", onAuth);
    return () => window.removeEventListener("carwash:auth-changed", onAuth);
  }, []);

  const addVehicle = (owner, { model, type, plate, color, lastWash, image, payment, service, transactionId, paymentMethod, paymentReference }) => {
    const id = generateId();
    appendHistory("washHistory", {
      vehicleId: id, owner, model: model || type || "", plate, color: color || "",
      lastWash: lastWash || new Date().toISOString().split("T")[0],
      payment: asPositive(payment), service: service || "", transactionId: transactionId || null,
      paymentMethod: paymentMethod || "Cash", paymentReference: paymentReference || "",
      hasImage: Boolean(image),
    });
    setState((s) => ({
      ...s,
      vehicles: {
        ...s.vehicles,
        [id]: {
          id, owner,
          model: model || type || "",
          type: type || model || "",
          plate,
          color: color || "",
          lastWash: lastWash || new Date().toISOString().split("T")[0],
          image: image || null,
          payment: asPositive(payment),
          paymentMethod: paymentMethod || "Cash",
          paymentReference: paymentReference || "",
          service: service || "",
          transactionId: transactionId || null,
        },
      },
      updatedAt: Date.now(),
    }));
    return id;
  };

  const deleteVehicle = (id) => {
    setState((s) => {
      const vehicles = { ...s.vehicles };
      delete vehicles[id];
      return withStamp({ ...s, vehicles });
    });
  };

  const getVehicles = () => Object.values(state?.vehicles || {});

  const addCashflowTx = ({ type, amount, description, date, category, paymentMethod, paymentReference }) => {
    const id = generateId();
    appendHistory("cashflowHistory", {
      id, date: date || todayISO(), type: type === "expense" ? "expense" : "income",
      amount: asPositive(amount), description: description || (type === "expense" ? "Expense" : "Income"),
      category: category || (type === "expense" ? "Other" : "Other Income"),
      paymentMethod: paymentMethod || "Cash", paymentReference: paymentReference || "",
    });
    setState((s) => ({
      ...s,
      cashflow: {
        ...s.cashflow,
        transactions: [
          ...(s.cashflow?.transactions || []),
          {
            id,
            date: date || todayISO(),
            type: type === "expense" ? "expense" : "income",
            amount: asPositive(amount),
            description: description || (type === "expense" ? "Expense" : "Income"),
            category: category || (type === "expense" ? "Other" : "Other Income"),
            paymentMethod: paymentMethod || "Cash",
            paymentReference: paymentReference || "",
          },
        ],
      },
      updatedAt: Date.now(),
    }));
    return id;
  };

  const deleteCashflowTx = (id) => {
    setState((s) => ({
      ...s,
      cashflow: { ...s.cashflow, transactions: (s.cashflow?.transactions || []).filter((t) => t.id !== id) },
      updatedAt: Date.now(),
    }));
  };

  const getCashflow = () => state?.cashflow || { transactions: [] };

  const addImageReport = (vehicleId, { note, imageBase64 }) => {
    const id = generateId();
    setState((s) => ({
      ...s,
      imagesReports: { ...s.imagesReports, [id]: { id, vehicleId, capturedAt: new Date().toISOString(), image: imageBase64 || null, note: note || "" } },
      updatedAt: Date.now(),
    }));
  };

  const deleteImageReport = (id) => {
    setState((s) => {
      const imagesReports = { ...s.imagesReports };
      delete imagesReports[id];
      return withStamp({ ...s, imagesReports });
    });
  };

  const getReports = () => Object.values(state?.imagesReports || {});

  const addUser = (username, password, role = "user") => {
    if (!username || !password) return;
    const name = String(username).trim();
    if (!name) return;
    setState((s) => ({ ...s, users: { ...s.users, [name]: { password, role: role || "user" } }, updatedAt: Date.now() }));
  };

  const updateUserRole = (username, role) => {
    setState((s) => {
      const existing = s.users?.[username];
      if (!existing) return s;
      const isTargetSuper = existing.role === "super_admin" || (username === "admin" && existing.role === "admin");
      const superCount = Object.entries(s.users || {}).filter(([, u]) => u?.role === "super_admin" || u?.role === "admin").length;
      const nextRole = role || "user";
      if (isTargetSuper && nextRole !== "super_admin" && superCount <= 1) return s;
      return withStamp({ ...s, users: { ...s.users, [username]: { ...existing, role: nextRole } } });
    });
  };

  const updateRolePermissions = (role, permissions) => {
    setState((s) => {
      const current = s.accessControl?.rolePermissions || {};
      return withStamp({
        ...s,
        accessControl: { ...(s.accessControl || {}), rolePermissions: { ...current, [role]: Array.isArray(permissions) ? permissions : (current[role] || []) } },
      });
    });
  };

  const deleteUser = (username) => {
    setState((s) => {
      const target = s.users?.[username];
      if (!target) return s;
      const superCount = Object.entries(s.users || {}).filter(([, u]) => u?.role === "super_admin" || u?.role === "admin").length;
      const isTargetSuper = target.role === "super_admin" || target.role === "admin" || username === "admin";
      if (isTargetSuper && superCount <= 1) return s;
      const users = { ...s.users };
      delete users[username];
      return withStamp({ ...s, users });
    });
  };

  const resetAll = () => {
    setState({
      users: defaultUsers(),
      vehicles: {},
      cashflow: { transactions: [] },
      imagesReports: {},
      accessControl: { rolePermissions: {
        super_admin: ["dashboard.view","wash.use","vehicles.view","vehicles.manage","cashflow.view","cashflow.manage","reports.view","reports.manage","receipts.view","cloud.sync","admin.view","users.view","users.manage","roles.manage","data.export","data.import","data.reset","modules.manage","carpet.view","carpet.create","carpet.manage","carpet.settings","carpet.notify"],
        admin: ["dashboard.view","wash.use","vehicles.view","vehicles.manage","cashflow.view","cashflow.manage","reports.view","reports.manage","receipts.view","cloud.sync","admin.view","users.view","users.manage","roles.manage","data.export","data.import","data.reset","modules.manage","carpet.view","carpet.create","carpet.manage","carpet.settings","carpet.notify"],
        cashier: ["dashboard.view","wash.use","vehicles.view","vehicles.manage","cashflow.view","cashflow.manage","reports.view","reports.manage","receipts.view","cloud.sync","carpet.view","carpet.manage"],
        home_owner: ["carpet.view","carpet.create","carpet.notify"],
        user: ["dashboard.view","vehicles.view","cashflow.view","reports.view","receipts.view"],
      }},
      updatedAt: Date.now(),
    });
  };

  const importState = (incoming) => {
    if (!incoming || typeof incoming !== "object") return false;
    setState({
      users: incoming.users && typeof incoming.users === "object" && Object.keys(incoming.users).length ? incoming.users : defaultUsers(),
      vehicles: incoming.vehicles && typeof incoming.vehicles === "object" ? incoming.vehicles : {},
      cashflow: { transactions: Array.isArray(incoming.cashflow?.transactions) ? incoming.cashflow.transactions : [] },
      imagesReports: incoming.imagesReports && typeof incoming.imagesReports === "object" ? incoming.imagesReports : {},
      accessControl: incoming.accessControl && typeof incoming.accessControl === "object" ? incoming.accessControl : undefined,
      updatedAt: Date.now(),
    });
    return true;
  };

  return (
    <StorageContext.Provider value={{ state, addVehicle, deleteVehicle, getVehicles, addCashflowTx, deleteCashflowTx, getCashflow, addImageReport, deleteImageReport, getReports, addUser, updateUserRole, updateRolePermissions, deleteUser, resetAll, importState, syncInfo, syncNow, pullNow, pushNow }}>
      {children}
    </StorageContext.Provider>
  );
};

export const useStorage = () => useContext(StorageContext);
