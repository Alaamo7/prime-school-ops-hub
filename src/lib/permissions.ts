import type { Dict } from "@/i18n/en";
import type { Role } from "@/types/desk";

/**
 * The four official roles, in display order.
 * NOTE: this table only DESCRIBES what each role is meant to do. Nothing enforces it yet:
 * there is no sign-in and no database. Real enforcement (backend + row level security) is
 * planned for the authentication phase.
 */
export const ROLES: Role[] = ["admin", "it_manager", "technician", "staff"];

export type Permission = keyof Dict["settings"]["perms"];

export const PERMISSIONS: Record<Permission, Role[]> = {
  createTickets: ["admin", "it_manager", "technician", "staff"],
  viewAllTickets: ["admin", "it_manager", "technician"],
  assignTickets: ["admin", "it_manager"],
  resolveTickets: ["admin", "it_manager", "technician"],
  manageAssets: ["admin", "it_manager", "technician"],
  viewReports: ["admin", "it_manager"],
  manageUsers: ["admin"],
  manageSettings: ["admin"],
};

export function can(role: Role, permission: Permission): boolean {
  return PERMISSIONS[permission].includes(role);
}
