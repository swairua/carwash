import React, { createContext, useContext, useState } from "react";
import { loadState } from "../utils/storage";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const state = loadState();
    const username = Object.keys(state.users)[0] || null;
    return username ? { username } : null;
  });

  const login = (username, password) => {
    const state = loadState();
    const found = state.users[username];
    if (!found || found.password !== password) return false;
    setUser({ username });
    return true;
  };

  const logout = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
