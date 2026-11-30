import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { loadState, saveState, generateId, defaultUsers } from "../utils/storage";
import { asPositive, todayISO } from "../utils/finance";
import { readHashState } from "../utils/syncLink";
import { fetchCloud, pushCloud, extractBusiness, stampOf } from "../utils/cloud";

const StorageContext = createContext();

export const StorageProvider = ({ children }) => {
  const [state, setState] = useState(() => {
    const fromLink = readHashState();
    if (fromLink && typeof fromLink === "object") {
      return {
        users:
          fromLink.users && typeof fromLink.users === "object" && Object.keys(fromLink.users).length
            ? fromLink.users
            : defaultUsers(),
        vehicles:
          fromLink.vehicles && typeof fromLink.vehicles === "object" ? fromLink.vehicles : {},
        cashflow: {
          transactions: Array.isArray(fromLink.cashflow?.transactions)
            ? fromLink.cashflow.transactions
            : [],
        },
        imagesReports:
          fromLink.imagesReports && typeof fromLink.imagesReports === "object"
            ? fromLink.imagesReports
            : {},
      };
    }
    return loadState();
  });

  const [syncInfo, setSyncInfo] = useState({
    status: "idle",
    lastSynced: null,
    remoteUpdatedAt: null,
  });

  // Cross-browser persistence: pull newer cloud data on startup, then push
  // local changes back. Credentials stay local; only business data is synced.
  const withStamp = (next) => ({ ...next, updatedAt: Date.now() });
  const cloudReady = useRef(false);
  const suppressPush = useRef(false);
  const pushTimer = useRef(null);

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
    setSyncInfo({ status: "pulled", lastSynced: Date.now(), remoteUpdatedAt: stamp });
    return true;
  };

  const pullNow = async () => {
    const remote = await fetchCloud();
    if (!remote) {
      setSyncInfo((i) => ({ ...i, status: "error" }));
      return false;
    }
    return applyRemote(remote);
  };

  const pushNow = async () => {
    const ok = await pushCloud(state);
    setSyncInfo((i) => ({
      ...i,
      status: ok ? "saved" : "error",
      lastSynced: ok ? Date.now() : i.lastSynced,
      remoteUpdatedAt: stampOf(state.updatedAt),
    }));
    return ok;
  };

  const syncNow = async () => {
    const remote = await fetchCloud();
    const remoteStamp = stampOf(remote?.updatedAt);
    const localStamp = stampOf(state.updatedAt);
    if (remoteStamp > localStamp) return applyRemote(remote);
    return pushNow();
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const remote = await fetchCloud();
        const localStamp = stampOf(loadState().updatedAt);
        const remoteStamp = stampOf(remote?.updatedAt);
        if (alive && remote && remoteStamp > localStamp) {
          applyRemote(remote);
        } else if (alive) {
          setSyncInfo((i) => ({ ...i, remoteUpdatedAt: remoteStamp || i.remoteUpdatedAt }));
        }
      } finally {
        if (alive) cloudReady.current = true;
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    saveState(state);
    if (!cloudReady.current) return;
    if (suppressPush.current) {
      suppressPush.current = false;
      return;
    }
    clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(async () => {
      const ok = await pushCloud(state).catch(() => false);
      if (ok) {
        setSyncInfo((i) => ({
          ...i,
          status: "saved",
          lastSynced: Date.now(),
          remoteUpdatedAt: stampOf(state.updatedAt),
        }));
      }
    }, 400);
    return () => clearTimeout(pushTimer.current);
  }, [state]);

  const addVehicle = (owner, { model, type, plate, color, lastWash, image, payment, service, transactionId, paymentMethod, paymentReference }) => {
    const id = generateId();
    setState((s) => ({
      ...s,
      vehicles: {
        ...s.vehicles,
        [id]: {
          id,
          owner,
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

  const getVehicles = () => Object.values(state.vehicles);

  const addCashflowTx = ({ type, amount, description, date, category, paymentMethod, paymentReference }) => {
    const id = generateId();
    setState((s) => ({
      ...s,
      cashflow: {
        ...s.cashflow,
        transactions: [
          ...s.cashflow.transactions,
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
      cashflow: {
        ...s.cashflow,
        transactions: s.cashflow.transactions.filter((t) => t.id !== id),
      },
      updatedAt: Date.now(),
    }));
  };

  const getCashflow = () => state.cashflow;

  const addImageReport = (vehicleId, { note, imageBase64 }) => {
    const id = generateId();
    setState((s) => ({
      ...s,
      imagesReports: {
        ...s.imagesReports,
        [id]: {
          id,
          vehicleId,
          capturedAt: new Date().toISOString(),
          image: imageBase64 || null,
          note: note || "",
        },
      },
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

  const getReports = () => Object.values(state.imagesReports);

  const addUser = (username, password, role = "user") => {
    if (!username || !password) return;
    setState((s) => ({
      ...s,
      users: { ...s.users, [username]: { password, role } },
      updatedAt: Date.now(),
    }));
  };

  const deleteUser = (username) => {
    setState((s) => {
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
      updatedAt: Date.now(),
    });
  };

  const importState = (incoming) => {
    if (!incoming || typeof incoming !== "object") return false;
    setState({
      users:
        incoming.users && typeof incoming.users === "object" && Object.keys(incoming.users).length
          ? incoming.users
          : defaultUsers(),
      vehicles: incoming.vehicles && typeof incoming.vehicles === "object" ? incoming.vehicles : {},
      cashflow: {
        transactions: Array.isArray(incoming.cashflow?.transactions)
          ? incoming.cashflow.transactions
          : [],
      },
      imagesReports:
        incoming.imagesReports && typeof incoming.imagesReports === "object"
          ? incoming.imagesReports
          : {},
      updatedAt: Date.now(),
    });
    return true;
  };

  return (
    <StorageContext.Provider
      value={{
        state,
        addVehicle,
        deleteVehicle,
        getVehicles,
        addCashflowTx,
        deleteCashflowTx,
        getCashflow,
        addImageReport,
        deleteImageReport,
        getReports,
        addUser,
        deleteUser,
        resetAll,
        importState,
        syncInfo,
        syncNow,
        pullNow,
        pushNow,
      }}
    >
      {children}
    </StorageContext.Provider>
  );
};

export const useStorage = () => useContext(StorageContext);
