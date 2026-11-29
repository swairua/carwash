import React, { createContext, useContext, useState } from "react";
import { loadState, saveState } from "../utils/storage";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const state = loadState();
    const stored = Object.values(state.users)[0];
    return stored ? { username: Object.keys(state.users).find(k => state.users[k] === stored) } : null;
  });

  const login = (username, password) => {
    const state = loadState();
    const u = state.users[username];
    if (!u) return false;
    if (u.password !== password) return false;
    setUser({ username });
    return true;
  };

  const logout = () => {
    setUser(null);
  };

  React.useEffect(() => {
    const state = loadState();
    if (Object.keys(state.users).length === 0) {
      const demoPassword = "1234";
      const state2 = loadState();
      state2.users.admin = { password: demoPassword, role: "admin" };
      saveState(state2);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);