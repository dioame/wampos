"use client";

import { useAuthStore } from "@/lib/store/auth-store";
import { canAccess, type Permission } from "@/lib/auth/roles";

export function usePermission(permission: Permission): boolean {
  const role = useAuthStore((s) => s.user?.role ?? "");
  return canAccess(role, permission);
}

export function useStaffRole() {
  return useAuthStore((s) => s.user?.role ?? "");
}
