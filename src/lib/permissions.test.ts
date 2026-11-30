import { describe, expect, it } from "vitest";
import { hasPermission, ROLE_PERMISSIONS } from "./permissions";

describe("role permissions", () => {
  it("does not allow users to manage roles except admins", () => {
    expect(hasPermission("admin", "manage_users")).toBe(true);
    for (const role of ["supervisor", "technician", "requester"] as const) expect(hasPermission(role, "manage_users")).toBe(false);
  });
  it("limits requesters to submitting and viewing their own tickets", () => {
    expect(ROLE_PERMISSIONS.requester).toEqual(["view_own_tickets", "create_tickets"]);
  });
  it("does not give technicians report or assignment administration", () => {
    expect(hasPermission("technician", "resolve_tickets")).toBe(true);
    expect(hasPermission("technician", "view_reports")).toBe(false);
    expect(hasPermission("technician", "assign_tickets")).toBe(false);
  });
});
