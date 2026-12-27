import { db } from "../firebase";
import { collection, addDoc, getDocs, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc } from "firebase/firestore";

// Firestore collection references
const COLLECTIONS = {
  vehicles: "vehicles",
  cashflow: "cashflow",
  imagesReports: "imagesReports",
  users: "users",
};

// ===== Firestore State Management (REPLACES localStorage) =====

export const fetchFromFirestore = async (collectionName) => {
  try {
    const docsRef = collection(db, COLLECTIONS[collectionName] || collectionName);
    const snapshot = await getDocs(docsRef);
    const items = {};

    snapshot.forEach((doc) => {
      items[doc.id] = { id: doc.id, ...doc.data() };
    });

    return items;
  } catch (error) {
    console.error(`Error fetching from Firestore (${collectionName}):`, error);
    return {};
  }
};

export const saveToFirestore = async (collectionName, data) => {
  try {
    const docsRef = collection(db, COLLECTIONS[collectionName] || collectionName);

    if (data.id) {
      // Update existing document
      await updateDoc(doc(db, COLLECTIONS[collectionName] || collectionName, data.id), data);
    } else {
      // Add new document
      const docRef = await addDoc(docsRef, data);
      return docRef.id;
    }
  } catch (error) {
    console.error(`Error saving to Firestore (${collectionName}):`, error);
    return null;
  }
};

export const subscribeToFirestore = (collectionName, callback) => {
  try {
    const docsRef = collection(db, COLLECTIONS[collectionName] || collectionName);
    return onSnapshot(docsRef, (snapshot) => {
      const items = {};
      snapshot.forEach((doc) => {
        items[doc.id] = { id: doc.id, ...doc.data() };
      });
      callback(items);
    });
  } catch (error) {
    console.error(`Error subscribing to Firestore (${collectionName}):`, error);
    return () => {};
  }
};

export const removeFromFirestore = async (collectionName, id) => {
  try {
    await deleteDoc(doc(db, COLLECTIONS[collectionName] || collectionName, id));
  } catch (error) {
    console.error(`Error removing from Firestore (${collectionName}):`, error);
  }
};

// ===== Firebase CRUD Operations for Carwash Data =====

// Vehicles
export const fetchVehicles = async () => fetchFromFirestore("vehicles");
export const saveVehicle = async (data) => saveToFirestore("vehicles", data);
export const deleteVehicle = async (id) => removeFromFirestore("vehicles", id);
export const subscribeVehicles = (callback) => subscribeToFirestore("vehicles", callback);

// Cashflow Transactions
export const fetchCashflow = async () => fetchFromFirestore("cashflow");
export const saveCashflowTx = async (data) => saveToFirestore("cashflow", data);
export const deleteCashflowTx = async (id) => removeFromFirestore("cashflow", id);
export const subscribeCashflow = (callback) => subscribeToFirestore("cashflow", callback);

// Images Reports
export const fetchReports = async () => fetchFromFirestore("imagesReports");
export const addImageReport = async (vehicleId, reportData) => {
  const data = {
    vehicleId,
    note: reportData.note || "",
    imageBase64: reportData.imageBase64 || null,
    capturedAt: new Date().toISOString(),
  };
  return saveToFirestore("imagesReports", data);
};
export const deleteReport = async (id) => removeFromFirestore("imagesReports", id);
export const subscribeReports = (callback) => subscribeToFirestore("imagesReports", callback);

// Users (user profiles)
export const fetchUsers = async () => fetchFromFirestore("users");
export const saveUserProfile = async (uid, profile) => {
  if (uid) {
    return saveToFirestore("users", { uid, ...profile });
  }
  return null;
};

// ===== FIRESTORE-ONLY: No localStorage =====
// The following functions use Firebase Firestore as the data source.
// They replace the former localStorage-based implementations.

// Session token - gets user ID from Firebase Auth state
export const getSessionToken = () => {
  // In Firebase-only mode, returns the user ID from the auth context
  // This is a placeholder - real implementation would use auth state
  // This is kept for component compatibility
  return null;
};

// Initial state (Firebase sync hydrates remote data).
export const loadState = () => ({
  vehicles: {},
  cashflow: { transactions: [] },
  imagesReports: {},
  users: defaultUsers(),
  accessControl: defaultAccessControl(),
  updatedAt: 0,
});

// Session is managed by Firebase Auth (AuthContext). Kept for compatibility.
export const loadSession = () => null;

// Firebase is the source of truth; no local persistence.
export const saveState = () => {};

// Default users (seeded from Firebase initialization)
export const defaultUsers = () => {
  return {
    admin: { password: "1234", role: "super_admin" },
    cashier: { password: "1000", role: "cashier" },
  };
};

// Keep generateId available
export const generateId = () => {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return Math.random().toString(36).substr(2, 9);
};

// Default access control
export const defaultAccessControl = () => ({
  rolePermissions: {
    super_admin: [
      "dashboard.view", "wash.use", "vehicles.view", "vehicles.manage",
      "cashflow.view", "cashflow.manage", "reports.view", "reports.manage",
      "receipts.view", "cloud.sync", "admin.view", "users.view", "users.manage",
      "roles.manage", "data.export", "data.import", "data.reset", "modules.manage",
      "carpet.view", "carpet.create", "carpet.manage", "carpet.settings", "carpet.notify"
    ],
    admin: [
      "dashboard.view", "wash.use", "vehicles.view", "vehicles.manage",
      "cashflow.view", "cashflow.manage", "reports.view", "reports.manage",
      "receipts.view", "cloud.sync", "admin.view", "users.view", "users.manage",
      "roles.manage", "data.export", "data.import", "data.reset", "modules.manage",
      "carpet.view", "carpet.create", "carpet.manage", "carpet.settings", "carpet.notify"
    ],
    cashier: [
      "dashboard.view", "wash.use", "vehicles.view", "vehicles.manage",
      "cashflow.view", "cashflow.manage", "reports.view", "reports.manage",
      "receipts.view", "cloud.sync", "carpet.view", "carpet.manage"
    ],
    home_owner: ["carpet.view", "carpet.create", "carpet.notify"],
    user: ["dashboard.view", "vehicles.view", "cashflow.view", "reports.view", "receipts.view"],
  },
});