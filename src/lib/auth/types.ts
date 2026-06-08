import type { StaffRole } from "./roles";

export interface StaffUser {
  id: string;
  pin: string;
  name: string;
  role: StaffRole;
  active: boolean;
}

export interface StaffUserInput {
  id: string;
  pin: string;
  name: string;
  role: StaffRole;
  active: boolean;
}
