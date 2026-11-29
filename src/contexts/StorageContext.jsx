import React, { createContext, useContext, useEffect, useState } from "react";
import { loadState, saveState, generateId } from "../utils/storage";

const StorageContext = createContext();

export const StorageProvider = ({ children }) => {
  const [state, setState] = useState(() => loadState());

  // Single source of truth: persist the whole JSON blob on every change.
  useEffect(() => {
    saveState(state);
  }, [state]);

  const addVehicle = (owner, { model, type, plate, color, lastWash, image, payment, service }) => {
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
          payment: Number(payment) || 0,
          service: service || "",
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

  const addCashflowTx = ({ type, amount, description }) => {
    const id = generateId();
    setState((s) => ({
      ...s,
      cashflow: {
        ...s.cashflow,
        transactions: [
          ...s.cashflow.transactions,
          {
            id,
            date: new Date().toISOString().split("T")[0],
            type,
            amount: Number(amount),
            description,
          },
        ],
      },
    }));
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
      }}
    >
      {children}
    </StorageContext.Provider>
  );
};

export const useStorage = () => useContext(StorageContext);
