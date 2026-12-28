import { demoRoleForEmail, demoTenantForEmail, isDefaultDemoUser } from "../demoAccounts";

describe("demoAccounts", () => {
  test("recognizes demo users", () => {
    expect(isDefaultDemoUser("admin@carwash.com")).toBe(true);
    expect(isDefaultDemoUser("carpet@carwash.com")).toBe(true);
    expect(isDefaultDemoUser("someone@example.com")).toBe(false);
  });

  test("maps demo roles", () => {
    expect(demoRoleForEmail("admin@carwash.com")).toBe("super_admin");
    expect(demoRoleForEmail("cashier@carwash.com")).toBe("cashier");
    expect(demoRoleForEmail("carwash@carwash.com")).toBe("admin");
    expect(demoRoleForEmail("homeowner@carwash.com")).toBe("customer");
    expect(demoRoleForEmail("unknown@carwash.com")).toBeNull();
  });

  test("maps demo tenants", () => {
    expect(demoTenantForEmail("carwash@carwash.com")).toEqual({
      tenantId: "tenant_carwash",
      tenantName: "Car Wash Tenant",
      activeModule: "carwash",
    });
    expect(demoTenantForEmail("carpet@carwash.com").tenantId).toBe("tenant_carpet");
    expect(demoTenantForEmail("admin@carwash.com")).toBeNull();
  });
});
