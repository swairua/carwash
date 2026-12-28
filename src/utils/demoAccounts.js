export const isDefaultDemoUser = (email) => {
  return [
    "admin@carwash.com",
    "cashier@carwash.com",
    "homeowner@carwash.com",
    "carwash@carwash.com",
    "carpet@carwash.com",
  ].includes(email);
};

export const demoRoleForEmail = (email) => {
  if (email === "admin@carwash.com") return "super_admin";
  if (email === "cashier@carwash.com") return "cashier";
  if (email === "homeowner@carwash.com") return "customer";
  if (email === "carwash@carwash.com") return "admin";
  if (email === "carpet@carwash.com") return "admin";
  return null;
};

export const demoTenantForEmail = (email) => {
  if (email === "carwash@carwash.com") {
    return { tenantId: "tenant_carwash", tenantName: "Car Wash Tenant", activeModule: "carwash" };
  }
  if (email === "carpet@carwash.com") {
    return { tenantId: "tenant_carpet", tenantName: "Carpet Tenant", activeModule: "carpet" };
  }
  return null;
};
