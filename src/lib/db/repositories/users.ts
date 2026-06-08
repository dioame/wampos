import type { SqliteDb } from "../client";
import { getSetting } from "./settings";
import type { StaffUser, StaffUserInput } from "@/lib/auth/types";
import { normalizeRole, type StaffRole } from "@/lib/auth/roles";

const STAFF_KEY = "staff_users";
const LEGACY_KEY = "demo_users";

function parseUsers(raw: string): StaffUser[] {
  const parsed = JSON.parse(raw) as Array<{
    id: string;
    pin: string;
    name: string;
    role: string;
    active?: boolean;
  }>;
  return parsed.map((u) => ({
    id: u.id,
    pin: u.pin,
    name: u.name,
    role: normalizeRole(u.role),
    active: u.active !== false,
  }));
}

export function saveStaffUsers(db: SqliteDb, users: StaffUser[]) {
  db.exec({
    sql: `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`,
    bind: [STAFF_KEY, JSON.stringify(users)],
  });
}

function ensureAdminAccount(users: StaffUser[]): StaffUser[] {
  if (users.some((u) => u.role === "admin")) return users;
  return [
    ...users,
    {
      id: "A001",
      pin: "0000",
      name: "Store Admin",
      role: "admin",
      active: true,
    },
  ];
}

export function getStaffUsers(db: SqliteDb): StaffUser[] {
  let raw = getSetting(db, STAFF_KEY);
  if (!raw) {
    raw = getSetting(db, LEGACY_KEY);
    if (raw) {
      const migrated = ensureAdminAccount(parseUsers(raw));
      saveStaffUsers(db, migrated);
      return migrated;
    }
    return [];
  }
  try {
    const users = parseUsers(raw);
    const withAdmin = ensureAdminAccount(users);
    if (withAdmin.length !== users.length) {
      saveStaffUsers(db, withAdmin);
    }
    return withAdmin;
  } catch {
    return [];
  }
}

export function getStaffUserById(db: SqliteDb, id: string): StaffUser | null {
  return (
    getStaffUsers(db).find((u) => u.id.toLowerCase() === id.toLowerCase()) ?? null
  );
}

export function validateLogin(
  db: SqliteDb,
  employeeId: string,
  pin: string,
): StaffUser | null {
  const user = getStaffUsers(db).find(
    (u) => u.id.toLowerCase() === employeeId.toLowerCase() && u.pin === pin,
  );
  if (!user || !user.active) return null;
  return user;
}

function idTaken(db: SqliteDb, id: string, excludeId?: string): boolean {
  const users = getStaffUsers(db);
  return users.some(
    (u) => u.id.toLowerCase() === id.toLowerCase() && u.id !== excludeId,
  );
}

export function createStaffUser(db: SqliteDb, input: StaffUserInput): StaffUser {
  const id = input.id.trim().toUpperCase();
  if (!id || !input.name.trim() || !input.pin) {
    throw new Error("Employee ID, name, and PIN are required.");
  }
  if (idTaken(db, id)) {
    throw new Error(`Employee ID "${id}" already exists.`);
  }
  const user: StaffUser = {
    id,
    pin: input.pin,
    name: input.name.trim(),
    role: input.role,
    active: input.active,
  };
  const users = getStaffUsers(db);
  saveStaffUsers(db, [...users, user]);
  return user;
}

export function updateStaffUser(
  db: SqliteDb,
  id: string,
  input: Omit<StaffUserInput, "id"> & { id?: string },
): StaffUser {
  const users = getStaffUsers(db);
  const idx = users.findIndex((u) => u.id === id);
  if (idx < 0) throw new Error("User not found.");
  if (!input.name.trim() || !input.pin) {
    throw new Error("Name and PIN are required.");
  }
  const updated: StaffUser = {
    id,
    pin: input.pin,
    name: input.name.trim(),
    role: input.role,
    active: input.active,
  };
  users[idx] = updated;
  saveStaffUsers(db, users);
  return updated;
}

export function setStaffUserActive(db: SqliteDb, id: string, active: boolean) {
  const users = getStaffUsers(db);
  const user = users.find((u) => u.id === id);
  if (!user) throw new Error("User not found.");
  if (!active && user.role === "admin") {
    const activeAdmins = users.filter((u) => u.role === "admin" && u.active && u.id !== id);
    if (activeAdmins.length === 0) {
      throw new Error("Cannot deactivate the last active administrator.");
    }
  }
  user.active = active;
  saveStaffUsers(db, users);
}
