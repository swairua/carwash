import {
  ROLES,
  PERMISSIONS,
  DEFAULT_ROLE_PERMISSIONS,
  normalizeRole,
  hasPermission,
  canAccessPath,
  normalizeAccessControl,
} from "../access";

describe("access utils", () => {
  test("normalizeRole maps legacy and known roles", () => {
    expect(normalizeRole("superadmin")).toBe(ROLES.SUPER_ADMIN);
    expect(normalizeRole("admin")).toBe(ROLES.ADMIN);
    expect(normalizeRole("homeowner")).toBe(ROLES.CUSTOMER);
    expect(normalizeRole("unknown")).toBe("unknown");
  });

  test("super admin keeps all permissions", () => {
    const ac = normalizeAccessControl({});
    expect(ac.rolePermissions[ROLES.SUPER_ADMIN]).toEqual(DEFAULT_ROLE_PERMISSIONS[ROLES.SUPER_ADMIN]);
    expect(hasPermission(ROLES.SUPER_ADMIN, PERMISSIONS.TENANTS_MANAGE, ac)).toBe(true);
  });

  test("admin does not get tenant management by default", () => {
    expect(hasPermission(ROLES.ADMIN, PERMISSIONS.TENANTS_MANAGE, DEFAULT_ROLE_PERMISSIONS)).toBe(false);
    expect(hasPermission(ROLES.ADMIN, PERMISSIONS.USERS_MANAGE, DEFAULT_ROLE_PERMISSIONS)).toBe(true);
  });

  test("cashier and customer path access follows permissions", () => {
    const ac = normalizeAccessControl({});
    expect(canAccessPath(ROLES.CASHIER, "/cashflow", ac)).toBe(true);
    expect(canAccessPath(ROLES.CASHIER, "/tenants", ac)).toBe(false);
    expect(canAccessPath(ROLES.CUSTOMER, "/carpet/book", ac)).toBe(true);
    expect(canAccessPath(ROLES.CUSTOMER, "/admin", ac)).toBe(false);
  });
});
