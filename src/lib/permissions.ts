import type { Role } from "@/types/desk";

export type Permission = "view_all_tickets" | "view_own_tickets" | "view_assets" | "view_users" | "create_tickets" | "assign_tickets" | "resolve_tickets" | "manage_assets" | "view_reports" | "manage_users" | "manage_settings";
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: ["view_all_tickets", "view_own_tickets", "view_assets", "view_users", "create_tickets", "assign_tickets", "resolve_tickets", "manage_assets", "view_reports", "manage_users", "manage_settings"],
  supervisor: ["view_all_tickets", "view_own_tickets", "view_assets", "view_users", "create_tickets", "assign_tickets", "resolve_tickets", "manage_assets", "view_reports"],
  technician: ["view_own_tickets", "view_assets", "create_tickets", "resolve_tickets", "manage_assets"],
  requester: ["view_own_tickets", "create_tickets"],
};
export function hasPermission(role: Role, permission: Permission) { return ROLE_PERMISSIONS[role].includes(permission); }
