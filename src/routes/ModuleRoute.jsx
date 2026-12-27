import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useStorage } from "../contexts/StorageContext";
import { useModules } from "../contexts/ModuleContext";
import { ACTIVE_MODULES, isModuleEnabled, moduleForPath } from "../utils/modules";
import { PERMISSIONS, hasPermission, isSuperAdminRole } from "../utils/access";

export function landingPath(user, activeModule, accessControl) {
  if (!user) return "/";
  const role = user.role;
  const carpetOnly = activeModule === ACTIVE_MODULES.CARPET;
  const carwashOnly = activeModule === ACTIVE_MODULES.CARWASH;
  if (!carpetOnly && hasPermission(role, PERMISSIONS.DASHBOARD_VIEW, accessControl)) return "/dashboard";
  if (!carwashOnly && hasPermission(role, PERMISSIONS.CARPET_MANAGE, accessControl)) return "/carpet/jobs";
  if (!carwashOnly && hasPermission(role, PERMISSIONS.CARPET_VIEW, accessControl)) return "/carpet/my";
  // Fallback: if user has carpet access but module is set to carwash, still send them to carpet.
  if (hasPermission(role, PERMISSIONS.CARPET_MANAGE, accessControl)) return "/carpet/jobs";
  if (hasPermission(role, PERMISSIONS.CARPET_VIEW, accessControl)) return "/carpet/my";
  if (isSuperAdminRole(role)) return "/admin";
  return "/";
}

export default function ModuleRoute({ permission, module, children }) {
  const { user } = useAuth();
  const { state } = useStorage();
  const { activeModule } = useModules();
  const location = useLocation();
  if (!user) return <Navigate to="/" replace />;
  if (permission && !hasPermission(user.role, permission, state.accessControl)) {
    return <Navigate to={landingPath(user, activeModule, state.accessControl)} replace />;
  }
  const path = module ? `/${module}` : location.pathname;
  const needed = moduleForPath(path);
  const carpetOnlyUser = !hasPermission(user.role, PERMISSIONS.DASHBOARD_VIEW, state.accessControl) && hasPermission(user.role, PERMISSIONS.CARPET_VIEW, state.accessControl);
  const allowCarpetForCarpetOnlyUser = needed === "carpet" && carpetOnlyUser;
  if (!isModuleEnabled(activeModule, path) && !allowCarpetForCarpetOnlyUser) {
    return <Navigate to={landingPath(user, activeModule, state.accessControl)} replace />;
  }
  return children;
}
