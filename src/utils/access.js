export const ROLES = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  CASHIER: "cashier",
  CUSTOMER: "customer",
  HOME_OWNER: "customer", // backward compat
  USER: "user",
};

export const ROLE_LABELS = {
  [ROLES.SUPER_ADMIN]: "Super Admin",
  [ROLES.ADMIN]: "Admin",
  [ROLES.CASHIER]: "Cashier",
  [ROLES.CUSTOMER]: "Customer",
  [ROLES.USER]: "User",
};

export const ROLE_OPTIONS = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.CASHIER, ROLES.CUSTOMER, ROLES.USER];

export const PERMISSIONS = {
  DASHBOARD_VIEW: "dashboard.view",
  WASH_USE: "wash.use",
  VEHICLES_VIEW: "vehicles.view",
  VEHICLES_MANAGE: "vehicles.manage",
  CASHFLOW_VIEW: "cashflow.view",
  CASHFLOW_MANAGE: "cashflow.manage",
  REPORTS_VIEW: "reports.view",
  REPORTS_MANAGE: "reports.manage",
  RECEIPTS_VIEW: "receipts.view",
  CLOUD_SYNC: "cloud.sync",
  ADMIN_VIEW: "admin.view",
  USERS_VIEW: "users.view",
  USERS_MANAGE: "users.manage",
  ROLES_MANAGE: "roles.manage",
  DATA_EXPORT: "data.export",
  DATA_IMPORT: "data.import",
  DATA_RESET: "data.reset",
  MODULES_MANAGE: "modules.manage",
  CARPET_VIEW: "carpet.view",
  CARPET_CREATE: "carpet.create",
  CARPET_MANAGE: "carpet.manage",
  CARPET_SETTINGS: "carpet.settings",
  CARPET_NOTIFY: "carpet.notify",
  TENANTS_MANAGE: "tenants.manage",
};

const ALL_PERMISSIONS = Object.values(PERMISSIONS);

export const DEFAULT_ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: ALL_PERMISSIONS,
  // Tenant/business admin: manages own records/settings, but not global tenant management.
  [ROLES.ADMIN]: ALL_PERMISSIONS.filter((p) => p !== PERMISSIONS.TENANTS_MANAGE),
  [ROLES.CASHIER]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.WASH_USE,
    PERMISSIONS.VEHICLES_VIEW,
    PERMISSIONS.VEHICLES_MANAGE,
    PERMISSIONS.CASHFLOW_VIEW,
    PERMISSIONS.CASHFLOW_MANAGE,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.REPORTS_MANAGE,
    PERMISSIONS.RECEIPTS_VIEW,
    PERMISSIONS.CLOUD_SYNC,
    PERMISSIONS.CARPET_VIEW,
    PERMISSIONS.CARPET_MANAGE,
  ],
  [ROLES.CUSTOMER]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.WASH_USE,
    PERMISSIONS.VEHICLES_VIEW,
    PERMISSIONS.RECEIPTS_VIEW,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.CARPET_VIEW,
    PERMISSIONS.CARPET_CREATE,
    PERMISSIONS.CARPET_NOTIFY,
  ],
  [ROLES.USER]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.VEHICLES_VIEW,
    PERMISSIONS.CASHFLOW_VIEW,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.RECEIPTS_VIEW,
  ],
};

export function normalizeAccessControl(accessControl) {
  const src = accessControl?.rolePermissions && typeof accessControl.rolePermissions === "object"
    ? accessControl.rolePermissions
    : {};
  const rolePermissions = {};
  for (const role of ROLE_OPTIONS) {
    const raw = Array.isArray(src[role]) ? src[role] : DEFAULT_ROLE_PERMISSIONS[role];
    const valid = raw.filter((p) => ALL_PERMISSIONS.includes(p));
    // Super admin always retains full access to prevent lockout.
    if (role === ROLES.SUPER_ADMIN) {
      rolePermissions[role] = [...ALL_PERMISSIONS];
    } else if (role === ROLES.ADMIN) {
      const withoutTenants = valid.filter((p) => p !== PERMISSIONS.TENANTS_MANAGE);
      rolePermissions[role] = Array.from(new Set(withoutTenants.length ? withoutTenants : DEFAULT_ROLE_PERMISSIONS[role]));
    } else {
      rolePermissions[role] = Array.from(new Set(valid));
    }
  }
  return { rolePermissions };
}

export function normalizeRole(role) {
  if (!role) return ROLES.USER;
  const r = String(role).toLowerCase().trim();
  if (r === "superadmin" || r === "super_admin" || r === "super-admin") return ROLES.SUPER_ADMIN;
  if (r === "admin") return ROLES.ADMIN;
  if (r === "cashier") return ROLES.CASHIER;
  if (r === "customer") return ROLES.CUSTOMER;
  if (r === "homeowner" || r === "home_owner" || r === "owner") return ROLES.CUSTOMER;
  return r;
}

export function isSuperAdminRole(role) {
  const r = normalizeRole(role);
  return r === ROLES.SUPER_ADMIN;
}

export function roleLabel(role) {
  const r = normalizeRole(role);
  return ROLE_LABELS[r] || (r ? r.charAt(0).toUpperCase() + r.slice(1) : "User");
}

export function permissionsForRole(role, accessControl) {
  const r = normalizeRole(role);
  const ac = normalizeAccessControl(accessControl);
  return ac.rolePermissions[r] || DEFAULT_ROLE_PERMISSIONS[r] || [];
}

export function hasPermission(role, permission, accessControl) {
  if (!permission) return true;
  const r = normalizeRole(role);
  if (isSuperAdminRole(r)) return true;
  return permissionsForRole(r, accessControl).includes(permission);
}

export function hasAnyPermission(role, permissions = [], accessControl) {
  return permissions.some((p) => hasPermission(role, p, accessControl));
}

export function canAccessPath(role, path, accessControl) {
  const rules = [
    { prefix: "/dashboard", permission: PERMISSIONS.DASHBOARD_VIEW },
    { prefix: "/wash", permission: PERMISSIONS.WASH_USE },
    { prefix: "/summary", permission: PERMISSIONS.DASHBOARD_VIEW },
    { prefix: "/closing", permission: PERMISSIONS.CASHFLOW_VIEW },
    { prefix: "/receipt", permission: PERMISSIONS.RECEIPTS_VIEW },
    { prefix: "/vehicles", permission: PERMISSIONS.VEHICLES_VIEW },
    { prefix: "/cashflow", permission: PERMISSIONS.CASHFLOW_VIEW },
    { prefix: "/reports", permission: PERMISSIONS.REPORTS_VIEW },
    { prefix: "/admin", permission: PERMISSIONS.ADMIN_VIEW },
    { prefix: "/tenants", permission: PERMISSIONS.TENANTS_MANAGE },
    { prefix: "/logs", permission: PERMISSIONS.ADMIN_VIEW },
    { prefix: "/carpet/book", permission: PERMISSIONS.CARPET_CREATE },
    { prefix: "/carpet/my", permission: PERMISSIONS.CARPET_VIEW },
    { prefix: "/carpet/jobs", permission: PERMISSIONS.CARPET_MANAGE },
    { prefix: "/carpet/settings", permission: PERMISSIONS.CARPET_SETTINGS },
    { prefix: "/carpet/notifications", permission: PERMISSIONS.CARPET_NOTIFY },
    { prefix: "/carpet", permission: PERMISSIONS.CARPET_VIEW },
  ];
  const rule = rules.find((x) => path === x.prefix || path.startsWith(x.prefix + "/"));
  if (!rule) return true;
  return hasPermission(role, rule.permission, accessControl);
}

