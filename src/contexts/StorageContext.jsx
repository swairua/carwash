import React, { createContext, useContext, useState } from "react";
import {
  loadState,
  saveState,
  generateId,
  STORAGE_KEY,
} from "../utils/storage";

const StorageContext = createContext();

export const StorageProvider = ({ children }) => {
  const [state, setState] = useState(() => loadState());

  const addVehicle = (owner, { type, plate, color, lastWash, image }) => {
    const id = generateId();
    const vehicle = {
      id,
      owner,
      type,
      plate,
      color,
      lastWash: lastWash || new Date().toISOString().split("T")[0],
      image: image || null,
    };
    setState((s) => {
      s.vehicles[id] = vehicle;
      return { ...s };
    });
    saveState(state);
  };

  const deleteVehicle = (id) => {
    setState((s) => {
      const { [id]: _, ...rest } = s.vehicles;
      return { ...s, vehicles: rest };
    });
    saveState(state);
  };

  const getVehicles = () => {
    return Object.values(state.vehicles);
  };

  const addCashflowTx = ({ type, amount, description }) => {
    const id = generateId();
    const tx = {
      id,
      date: new Date().toISOString().split("T")[0],
      type,
      amount: Number(amount),
      description,
    };
    setState((s) => {
      s.cashflow.transactions.push(tx);
      return { ...s };
    });
    saveState(state);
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
    saveState(state);
  };

  const getCashflow = () => {
    return state.cashflow;
  };

  const addImageReport = (vehicleId, { note, imageBase64 }) => {
    const id = generateId();
    const report = {
      id,
      vehicleId,
      capturedAt: new Date().toISOString(),
      image: imageBase64 || null,
      note: note || "",
    };
    setState((s) => {
      s.imagesReports[id] = report;
      return { ...s };
    });
    saveState(state);
    return id;
  };

  const deleteImageReport = (id) => {
    setState((s) => {
      const { [id]: _, ...rest } = s.imagesReports;
      return { ...s, imagesReports: rest };
    });
    saveState(state);
  };

  const getReports = () => {
    return Object.values(state.imagesReports);
  };

  const resetAll = () => {
    setState({
      users: {},
      vehicles: {},
      cashflow: { transactions: [] },
      imagesReports: {},
    });
    saveState({
      users: {},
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
        resetAll,
      }}
    >
      {children}
    </StorageContext.Provider>
  );
};

export const useStorage = () => useContext(StorageContext);