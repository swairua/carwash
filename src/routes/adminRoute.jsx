import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useStorage } from "../contexts/StorageContext";
import { PERMISSIONS, hasPermission } from "../utils/access";

const AdminRoute = ({ children }) => {
  const { user } = useAuth();
  const { state } = useStorage();
  if (!user) return <Navigate to="/" replace />;
  if (!hasPermission(user.role, PERMISSIONS.ADMIN_VIEW, state.accessControl)) return <Navigate to="/dashboard" replace />;
  return children;
};

export default AdminRoute;
