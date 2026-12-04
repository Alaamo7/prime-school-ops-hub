import type { Dict } from "@/i18n/en";
import type { Role } from "@/types/desk";

/** The four official roles, in display order. */
export const ROLES: Role[] = ["admin", "it_manager", "technician", "staff"];

/**
 * Server-side permission matrix. Server Functions in `src/data/service-desk.ts` check it with
 * `hasPermission`; the database row level security policies in `database/reference` repeat it.
 */
export type Permission =
  | "view_all_tickets"
  | "view_own_tickets"
  | "view_assets"
  | "view_users"
  | "create_tickets"
  | "assign_tickets"
  | "resolve_tickets"
  | "manage_assets"
  | "view_reports"
  | "manage_users"
  | "manage_settings";

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: [
    "view_all_tickets",
    "view_own_tickets",
    "view_assets",
    "view_users",
    "create_tickets",
    "assign_tickets",
    "resolve_tickets",
    "manage_assets",
    "view_reports",
    "manage_users",
    "manage_settings",
  ],
  it_manager: [
    "view_all_tickets",
    "view_own_tickets",
    "view_assets",
    "view_users",
    "create_tickets",
    "assign_tickets",
    "resolve_tickets",
    "manage_assets",
    "view_reports",
  ],
  technician: [
    "view_own_tickets",
    "view_assets",
    "create_tickets",
    "resolve_tickets",
    "manage_assets",
  ],
  staff: ["view_own_tickets", "create_tickets"],
};

export function hasPermission(role: Role, permission: Permission) {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** Rows shown in the Settings > Roles & permissions table. Same matrix as above. */
export type SettingsPermission = keyof Dict["settings"]["perms"];

const SETTINGS_TO_PERMISSION: Record<SettingsPermission, Permission> = {
  createTickets: "create_tickets",
  viewAllTickets: "view_all_tickets",
  assignTickets: "assign_tickets",
  resolveTickets: "resolve_tickets",
  manageAssets: "manage_assets",
  viewReports: "view_reports",
  manageUsers: "manage_users",
  manageSettings: "manage_settings",
};

export const PERMISSIONS = Object.keys(SETTINGS_TO_PERMISSION) as SettingsPermission[];

export function can(role: Role, permission: SettingsPermission): boolean {
  return hasPermission(role, SETTINGS_TO_PERMISSION[permission]);
}
