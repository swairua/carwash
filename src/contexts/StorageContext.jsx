import React, { createContext, useContext, useEffect, useState } from "react";
import { loadState, saveState, generateId } from "../utils/storage";
import { asPositive, todayISO } from "../utils/finance";
import { readHashState } from "../utils/syncLink";

const StorageContext = createContext();

export const StorageProvider = ({ children }) => {
  const [state, setState] = useState(() => {
    const fromLink = readHashState();
    if (fromLink && typeof fromLink === "object") {
      return {
        users:
          fromLink.users && typeof fromLink.users === "object" && Object.keys(fromLink.users).length
            ? fromLink.users
            : { admin: { password: "1234", role: "admin" } },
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

  // Single source of truth: persist the whole JSON blob on every change.
  useEffect(() => {
    saveState(state);
  }, [state]);

  const addVehicle = (owner, { model, type, plate, color, lastWash, image, payment, service, transactionId }) => {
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
          service: service || "",
          transactionId: transactionId || null,
        },
      },
    }));
    return id;
  };

  const deleteVehicle = (id) => {
    setState((s) => {
      const vehicles = { ...s.vehicles };
      delete vehicles[id];
      return { ...s, vehicles };
    });
  };

  const getVehicles = () => Object.values(state.vehicles);

  const addCashflowTx = ({ type, amount, description, date, category }) => {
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
          },
        ],
      },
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
    }));
  };

  const deleteImageReport = (id) => {
    setState((s) => {
      const imagesReports = { ...s.imagesReports };
      delete imagesReports[id];
      return { ...s, imagesReports };
    });
  };

  const getReports = () => Object.values(state.imagesReports);

  const addUser = (username, password, role = "user") => {
    if (!username || !password) return;
    setState((s) => ({
      ...s,
      users: { ...s.users, [username]: { password, role } },
    }));
  };

  const deleteUser = (username) => {
    setState((s) => {
      const users = { ...s.users };
      delete users[username];
      return { ...s, users };
    });
  };

  const resetAll = () => {
    setState({
      users: { admin: { password: "1234", role: "admin" } },
      vehicles: {},
      cashflow: { transactions: [] },
      imagesReports: {},
    });
  };

  const importState = (incoming) => {
    if (!incoming || typeof incoming !== "object") return false;
    setState({
      users:
        incoming.users && typeof incoming.users === "object" && Object.keys(incoming.users).length
          ? incoming.users
          : { admin: { password: "1234", role: "admin" } },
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
      }}
    >
      {children}
    </StorageContext.Provider>
  );
};

export const useStorage = () => useContext(StorageContext);
