import React, { createContext, useContext, useState } from "react";
import { loadState, loadSession, saveSession } from "../utils/storage";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const session = loadSession();
    if (!session?.username) return null;
    const state = loadState();
    const found = state.users[session.username];
    if (!found) return null;
    return { username: session.username, role: found.role || session.role || "user" };
  });

  const login = (username, password) => {
    const state = loadState();
    const found = state.users[username];
    if (!found || found.password !== password) return false;
    const next = { username, role: found.role || "user" };
    setUser(next);
    saveSession(next);
    return true;
  };

  const logout = () => {
    setUser(null);
    saveSession(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
