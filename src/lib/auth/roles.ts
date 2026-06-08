export type StaffRole = "cashier" | "supervisor" | "admin";

export type Permission =
  | "pos"
  | "history"
  | "reports"
  | "products"
  | "products.import"
  | "settings"
  | "users";

const ROLE_PERMISSIONS: Record<StaffRole, Permission[]> = {
  cashier: ["pos", "history"],
  supervisor: ["pos", "history", "reports", "products", "products.import", "settings"],
  admin: ["pos", "history", "reports", "products", "products.import", "settings", "users"],
};

export const STAFF_ROLES: StaffRole[] = ["cashier", "supervisor", "admin"];

export const ROLE_LABELS: Record<StaffRole, string> = {
  cashier: "Cashier",
  supervisor: "Supervisor",
  admin: "Administrator",
};

export function normalizeRole(role: string): StaffRole {
  const r = role.toLowerCase();
  if (r === "supervisor" || r === "admin" || r === "cashier") return r;
  return "cashier";
}

export function canAccess(role: string, permission: Permission): boolean {
  const normalized = normalizeRole(role);
  return ROLE_PERMISSIONS[normalized]?.includes(permission) ?? false;
}

export function getRolePermissions(role: string): Permission[] {
  return ROLE_PERMISSIONS[normalizeRole(role)] ?? [];
}
