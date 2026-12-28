import React, { createContext, useContext, useMemo, useState, useEffect } from "react";
import { auth, db, onAuthStateChanged, signOut as firebaseSignOut } from "../firebase";
import { collection, addDoc, getDocs, onSnapshot, doc, updateDoc, deleteDoc, getDoc, setDoc } from "firebase/firestore";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { roleLabel, isSuperAdminRole, hasPermission, canAccessPath } from "../utils/access";
import { generateId } from "../utils/storage";
import { registerFcmToken } from "../utils/fcm";

// Firestore collections
const USERS_COLLECTION = "users";
const VEHICLES_COLLECTION = "vehicles";
const CASHFLOW_COLLECTION = "cashflow";
const IMAGES_REPORTS_COLLECTION = "imagesReports";

// Auth Context
const AuthContext = createContext();

function normalizeUserFromFirestore(userDoc) {
  if (!userDoc) return null;
  const data = userDoc.data();
  return {
    uid: userDoc.id,
    email: data.email || "",
    displayName: data.displayName || data.email?.split("@")[0] || "",
    role: data.role || "user",
    tenant: data.tenant || null,
    isFirebase: true,
  };
}

// Check if email is a default demo user
const isDefaultDemoUser = (email) => {
  return ["admin@carwash.com", "cashier@carwash.com", "homeowner@carwash.com", "carwash@carwash.com", "carpet@carwash.com"].includes(email);
};

const demoRoleForEmail = (email) => {
  if (email === "admin@carwash.com") return "super_admin";
  if (email === "cashier@carwash.com") return "cashier";
  if (email === "homeowner@carwash.com") return "customer";
  if (email === "carwash@carwash.com") return "admin"; // Car Wash only tenant admin
  if (email === "carpet@carwash.com") return "admin"; // Carpet only tenant admin
  return null;
};

const demoTenantForEmail = (email) => {
  if (email === "carwash@carwash.com") return { tenantId: "tenant_carwash", tenantName: "Car Wash Tenant", activeModule: "carwash" };
  if (email === "carpet@carwash.com") return { tenantId: "tenant_carpet", tenantName: "Carpet Tenant", activeModule: "carpet" };
  return null;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isFirebaseAuth, setIsFirebaseAuth] = useState(false);

  // Set up Firebase auth state listener
  useEffect(() => {
    if (!auth) {
      setIsInitialized(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setIsInitialized(true);
      if (firebaseUser) {
        const email = firebaseUser.email || "";
        const demoRole = demoRoleForEmail(email);
        let role = demoRole || "user";
        let profileTenant = null;
        let profileModule = null;
        try {
          const userRef = doc(db, USERS_COLLECTION, firebaseUser.uid);
          const snap = await Promise.race([getDoc(userRef), new Promise((_,rej)=>setTimeout(()=>rej(new Error('firestore-timeout')),4000))]);
          if (snap.exists()) {
            const data = snap.data() || {};
            role = data.role || role;
            profileTenant = data.tenant || null;
            profileModule = data.activeModule || null;
          }
          if (demoRole) role = demoRole; // enforce demo role
        } catch (e) {
          // keep fallback role
        }
        const demoTenant = demoTenantForEmail(email);
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || (email ? email.split("@")[0] : ""),
          username: email ? email.split("@")[0] : "",
          role,
          token: firebaseUser.uid,
          tenant: demoTenant ? { id: demoTenant.tenantId, name: demoTenant.tenantName } : (profileTenant || null),
          activeModule: demoTenant?.activeModule || profileModule || null,
          isFirebase: true,
        });
        setIsFirebaseAuth(true);
        registerFcmToken({ uid: firebaseUser.uid, email });

        // Sync user profile from Firestore
        syncUserProfile(firebaseUser.uid, email, role);
        window.dispatchEvent(new Event("carwash:auth-changed"));
      } else {
        setUser(null);
        setIsFirebaseAuth(false);
        setUsersCache({});
      }
    });
    return () => unsubscribe();
  }, [auth]);

  // State for Firestore users cache
  const [usersCache, setUsersCache] = useState({});

  // Sync user profile to Firestore
  const syncUserProfile = async (uid, email, role) => {
    try {
      const userRef = doc(db, USERS_COLLECTION, uid);
      const snap = await getDoc(userRef);
      const resolvedRole = role || demoRoleForEmail(email) || "user";
      const demoTenant = demoTenantForEmail(email);

      if (snap.exists()) {
        const patch = {
          email,
          role: resolvedRole,
          updatedAt: Date.now(),
        };
        if (demoTenant) {
          patch.tenant = { id: demoTenant.tenantId, name: demoTenant.tenantName };
          patch.activeModule = demoTenant.activeModule;
        }
        await updateDoc(userRef, patch);
      } else {
        await setDoc(userRef, {
          email,
          role: resolvedRole,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          tenant: demoTenant ? { id: demoTenant.tenantId, name: demoTenant.tenantName } : null,
          activeModule: demoTenant?.activeModule || null,
        });
      }

      if (demoTenant) {
        await setDoc(doc(db, "tenants", demoTenant.tenantId), {
          name: demoTenant.tenantName,
          activeModule: demoTenant.activeModule,
          status: "active",
          adminEmail: email,
          updatedAt: Date.now(),
        }, { merge: true });
      }

      await loadUsersFromFirestore();
    } catch (err) {
      console.error("Error syncing user profile:", err);
    }
  };

  // Load all users from Firestore into cache
  const loadUsersFromFirestore = async () => {
    try {
      const usersRef = collection(db, USERS_COLLECTION);
      const snap = await getDocs(usersRef);
      const cache = {};

      snap.forEach((doc) => {
        const data = doc.data();
        cache[doc.id] = {
          uid: doc.id,
          email: data.email || "",
          role: data.role || "user",
          tenant: data.tenant || null,
        };
      });

      setUsersCache(cache);
    } catch (err) {
      console.error("Error loading users from Firestore:", err);
    }
  };

  // Initialize users cache (Firestore)
  useEffect(() => {
    loadUsersFromFirestore().catch(() => {});
  }, []);

  // No local session fallback (Firebase only)
  useEffect(() => {
    if (isInitialized && !isFirebaseAuth) setUser(null);
  }, [isInitialized, isFirebaseAuth]);

  // Listen for Firestore changes to keep user data in sync
  useEffect(() => {
    if (!isFirebaseAuth || !isInitialized) return;

    const usersRef = collection(db, USERS_COLLECTION);
    const unsubscribe = onSnapshot(usersRef, (snap) => {
      const cache = {};
      snap.forEach((doc) => {
        const data = doc.data();
        cache[doc.id] = {
          uid: doc.id,
          email: data.email || "",
          role: data.role || "user",
          tenant: data.tenant || null,
        };
      });
      setUsersCache(cache);
    });

    return () => unsubscribe();
  }, [isFirebaseAuth, isInitialized]);

  // ===== LOGIN: Firebase Email/Password =====
  const normalizeLoginEmail = (input) => {
    const raw = String(input || "").trim();
    if (!raw) return "";
    if (raw.includes("@")) return raw.toLowerCase();
    const key = raw.toLowerCase();
    if (key === "admin") return "admin@carwash.com";
    if (key === "cashier") return "cashier@carwash.com";
    if (key === "homeowner" || key === "home_owner" || key === "customer") return "homeowner@carwash.com";
    if (key === "carwash" || key === "carwashadmin" || key === "carwashtenant") return "carwash@carwash.com";
    if (key === "carpet" || key === "carpetadmin" || key === "carpettenant") return "carpet@carwash.com";
    return `${key}@carwash.com`;
  };

  const login = async (username, password) => {
    try {
      const email = normalizeLoginEmail(username);
      let userCred;
      try {
        userCred = await signInWithEmailAndPassword(auth, email, password);
      } catch (signInErr) {
        const code = signInErr?.code || "";
        const isDemo = isDefaultDemoUser(email);
        const canAutoProvision =
          isDemo &&
          (code === "auth/invalid-credential" ||
            code === "auth/user-not-found" ||
            code === "auth/wrong-password");
        if (canAutoProvision) {
          if (String(password || "").length < 6) {
            throw new Error("Demo password must be at least 6 characters.");
          }
          // Auto-provision demo accounts if missing in Firebase Auth
          userCred = await createUserWithEmailAndPassword(auth, email, password);
          const demoRole = demoRoleForEmail(email) || "user";
          syncUserProfile(userCred.user.uid, email, demoRole).catch(()=>{});
        } else {
          throw signInErr;
        }
      }

      // Load user profile from Firestore
      const demoRole = demoRoleForEmail(email);
      let role = demoRole || "user";
      try {
        const userRef = doc(db, USERS_COLLECTION, userCred.user.uid);
        const snap = await Promise.race([getDoc(userRef), new Promise((_,rej)=>setTimeout(()=>rej(new Error('firestore-timeout')),4000))]);
        if (snap.exists()) {
          role = snap.data().role || role;
        }
        if (demoRole) role = demoRole; // enforce demo role
        // Best-effort profile sync (don't block login on Firestore errors)
        syncUserProfile(userCred.user.uid, email, role).catch(()=>{});
      } catch {
        // Firestore may be offline/unavailable; fall back to demo/default role
        if (demoRole) role = demoRole;
      }

      const demoTenant = demoTenantForEmail(email);
      setUser({
        uid: userCred.user.uid,
        email: userCred.user.email,
        displayName: userCred.user.displayName,
        role: role,
        token: userCred.user.uid,
        tenant: demoTenant ? { id: demoTenant.tenantId, name: demoTenant.tenantName } : null,
        activeModule: demoTenant?.activeModule || null,
        isFirebase: true,
      });

      setIsFirebaseAuth(true);

      saveSessionFirestore({
        uid: userCred.user.uid,
        email: userCred.user.email,
        role: role,
        isFirebase: true,
      });


      window.dispatchEvent(new Event("carwash:auth-changed"));
      return true;
    } catch (err) {
      // Demo fallback: allow local demo session if Firebase Auth/network is unavailable
      try {
        const email = normalizeLoginEmail(username);
        const demoRole = demoRoleForEmail(email);
        if (demoRole && String(password || "").length >= 4) {
          const localUser = {
            uid: `local-${email}`,
            email,
            displayName: email.split("@")[0],
            username: email.split("@")[0],
            role: demoRole,
            token: `local-${email}`,
            tenant: null,
            isFirebase: false,
          };
          // Firebase-only mode: do not create local sessions
          throw err;
        }
      } catch {}
      alert(err.message || "Login failed");
      return false;
    }
  };

  // ===== SIGN UP: Firebase Email/Password =====
  const signUp = async (username, password) => {
    if (username && password) {
      try {
        const email = normalizeLoginEmail(username);
        const userCred = await createUserWithEmailAndPassword(auth, email, password);

        // Create user profile in Firestore
        await syncUserProfile(userCred.user.uid, userCred.user.email, "user");

        setUser({
          uid: userCred.user.uid,
          email: userCred.user.email,
          displayName: userCred.user.displayName,
          role: "user",
          token: userCred.user.uid,
          tenant: null,
          isFirebase: true,
        });

        setIsFirebaseAuth(true);

        saveSessionFirestore({
          uid: userCred.user.uid,
          email: userCred.user.email,
          role: "user",
          isFirebase: true,
        });

        window.dispatchEvent(new Event("carwash:auth-changed"));
        return true;
      } catch (err) {
        alert(err.message || "Sign up failed");
        return false;
      }
    }

    alert("Use Firebase Email/Password to sign in or sign up");
    return false;
  };

  // ===== LOGOUT =====
  const logout = async () => {
    setUser(null);
    saveSessionFirestore(null);
    try {
      await firebaseSignOut(auth);
    } catch { /* local logout done */ }
    window.dispatchEvent(new Event("carwash:auth-changed"));
  };

  // ===== FIRESTORE OPERATIONS =====

  // ========== VEHICLES ==========
  const saveVehicle = async (vehicleData) => {
    try {
      const data = {
        ...vehicleData,
        id: vehicleData.id || generateId(),
        owner: vehicleData.owner || user?.uid || "",
        createdAt: vehicleData.createdAt || Date.now(),
        updatedAt: Date.now(),
      };
      await addDoc(collection(db, VEHICLES_COLLECTION), data);
      return data.id;
    } catch (err) {
      console.error("Error saving vehicle:", err);
      return null;
    }
  };

  const deleteVehicle = async (id) => {
    try {
      await deleteDoc(doc(db, VEHICLES_COLLECTION, id));
    } catch (err) {
      console.error("Error deleting vehicle:", err);
    }
  };

  const fetchVehicles = async () => {
    try {
      const vehiclesRef = collection(db, VEHICLES_COLLECTION);
      const snap = await getDocs(vehiclesRef);
      const vehicles = {};
      snap.forEach((doc) => {
        vehicles[doc.id] = { id: doc.id, ...doc.data() };
      });
      return vehicles;
    } catch (err) {
      console.error("Error fetching vehicles:", err);
      return {};
    };
  };

  const subscribeVehicles = (callback) => {
    try {
      const vehiclesRef = collection(db, VEHICLES_COLLECTION);
      return onSnapshot(vehiclesRef, (snap) => {
        const vehicles = {};
        snap.forEach((doc) => {
          vehicles[doc.id] = { id: doc.id, ...doc.data() };
        });
        callback(vehicles);
      });
    } catch (err) {
      console.error("Error subscribing to vehicles:", err);
      return () => {};
    }
  };

  // ========== CASHFLOW TRANSACTIONS ==========
  const saveCashflowTx = async (txData) => {
    try {
      const data = {
        ...txData,
        id: txData.id || generateId(),
        date: txData.date || new Date().toISOString().split("T")[0],
        createdAt: Date.now(),
      };
      await addDoc(collection(db, CASHFLOW_COLLECTION), data);
      return data.id;
    } catch (err) {
      console.error("Error saving cashflow transaction:", err);
      return null;
    }
  };

  const deleteCashflowTx = async (id) => {
    try {
      await deleteDoc(doc(db, CASHFLOW_COLLECTION, id));
    } catch (err) {
      console.error("Error deleting cashflow transaction:", err);
    }
  };

  const fetchCashflow = async () => {
    try {
      const cashflowRef = collection(db, CASHFLOW_COLLECTION);
      const snap = await getDocs(cashflowRef);
      const transactions = {};
      snap.forEach((doc) => {
        transactions[doc.id] = { id: doc.id, ...doc.data() };
      });
      return transactions;
    } catch (err) {
      console.error("Error fetching cashflow:", err);
      return {};
    }
  };

  const subscribeCashflow = (callback) => {
    try {
      const cashflowRef = collection(db, CASHFLOW_COLLECTION);
      return onSnapshot(cashflowRef, (snap) => {
        const transactions = {};
        snap.forEach((doc) => {
          transactions[doc.id] = { id: doc.id, ...doc.data() };
        });
        callback(transactions);
      });
    } catch (err) {
      console.error("Error subscribing to cashflow:", err);
      return () => {};
    }
  };

  // ========== IMAGES REPORTS ==========
  const addImageReport = async (vehicleId, reportData) => {
    try {
      const data = {
        vehicleId,
        note: reportData.note || "",
        imageBase64: reportData.imageBase64 || null,
        capturedAt: new Date().toISOString(),
        owner: user?.uid || "",
      };
      await addDoc(collection(db, IMAGES_REPORTS_COLLECTION), data);
      return data;
    } catch (err) {
      console.error("Error adding image report:", err);
      return null;
    }
  };

  const deleteReport = async (id) => {
    try {
      await deleteDoc(doc(db, IMAGES_REPORTS_COLLECTION, id));
    } catch (err) {
      console.error("Error deleting image report:", err);
    }
  };

  const fetchReports = async () => {
    try {
      const reportsRef = collection(db, IMAGES_REPORTS_COLLECTION);
      const snap = await getDocs(reportsRef);
      const reports = {};
      snap.forEach((doc) => {
        reports[doc.id] = { id: doc.id, ...doc.data() };
      });
      return reports;
    } catch (err) {
      console.error("Error fetching reports:", err);
      return {};
    }
  };

  const subscribeReports = (callback) => {
    try {
      const reportsRef = collection(db, IMAGES_REPORTS_COLLECTION);
      return onSnapshot(reportsRef, (snap) => {
        const reports = {};
        snap.forEach((doc) => {
          reports[doc.id] = { id: doc.id, ...doc.data() };
        });
        callback(reports);
      });
    } catch (err) {
      console.error("Error subscribing to reports:", err);
      return () => {};
    }
  };

  // ========== SESSION STORAGE (Firestore-based) =====
  const saveSessionFirestore = async (session) => {
    try {
      if (session) {
        const { uid, email, role } = session;
        await syncUserProfile(uid, email, role);
      } else {
        // Sign out: clear session
        setUser(null);
        setIsFirebaseAuth(false);
      }
    } catch (err) {
      console.error("Error saving session to Firestore:", err);
    }
  };

  // ========== USER PERMISSIONS FROM FIRESTORE =====
  const getUserPermissions = (role) => {
    // Base permissions by role
    const basePermissions = {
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
      home_owner: [
        "carpet.view", "carpet.create", "carpet.notify"
      ],
      user: [
        "dashboard.view", "vehicles.view", "cashflow.view", "reports.view", "receipts.view"
      ],
    };

    return basePermissions[role] || basePermissions.user;
  };

  // ========== VALUE COMPUTATION =====
  const value = useMemo(() => ({
    user,
    login,
    logout,
    role: user?.role || null,
    tenant: user?.tenant || null,
    roleLabel: user ? roleLabel(user.role) : null,
    permissions: user ? getUserPermissions(user.role) : [],
    isSuperAdmin: user ? isSuperAdminRole(user.role) : false,
    can: (permission) => (user ? hasPermission(user.role, permission) : false),
    canAccess: (path) => (user ? canAccessPath(user.role, path) : false),
    isFirebase: user?.isFirebase || false,
    usersCache,
  }), [user, usersCache]);

  return (
    <AuthContext.Provider value={value}>
      {isInitialized ? children : null}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);



