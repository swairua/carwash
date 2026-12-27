import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useStorage } from "../contexts/StorageContext";
import { hasPermission } from "../utils/access";

export default function PermissionRoute({ permission, children }) {
  const { user } = useAuth();
  const { state } = useStorage();
  if (!user) return <Navigate to="/" replace />;
  if (permission && !hasPermission(user.role, permission, state.accessControl)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}
