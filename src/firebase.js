import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail } from "firebase/auth";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

// Firebase config (env vars preferred; fallback keeps deploys working when env isn't injected at build time)
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "AIzaSyDtFAm6PVxB-ld9GO9onU44UfkNSHGHlxQ",
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "timelog-b847f.firebaseapp.com",
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "timelog-b847f",
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "timelog-b847f.firebasestorage.app",
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || "154584450443",
  appId: process.env.REACT_APP_FIREBASE_APP_ID || "1:154584450443:web:96ab823cc50f5e95e41b8e",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const messaging = getMessaging(app);

// Export core Firebase services
export { auth, db, storage, messaging };

// Auth functions
export { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail };

// Firestore functions
export { collection, addDoc, getDocs, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc };

// Storage functions
export { ref, uploadBytes, getDownloadURL };

// Messaging functions
export { getMessaging, getToken, onMessage };

// Initialize Firebase app (default export)
export default app;