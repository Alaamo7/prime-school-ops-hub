import { describe, expect, it } from "vitest";

import { USERS } from "@/data/mock/users";
import { ar } from "@/i18n/ar";
import { en } from "@/i18n/en";
import { can, hasPermission, PERMISSIONS, ROLE_PERMISSIONS, ROLES } from "./permissions";

describe("roles", () => {
  it("are exactly Admin, IT Manager, Technician and Staff", () => {
    expect(ROLES).toEqual(["admin", "it_manager", "technician", "staff"]);
    expect(Object.keys(ROLE_PERMISSIONS).sort()).toEqual([...ROLES].sort());
  });

  it("have a label and description in English and Arabic", () => {
    for (const r of ROLES) {
      expect(en.role[r]).toBeTruthy();
      expect(ar.role[r]).toBeTruthy();
      expect(en.roleDescription[r]).toBeTruthy();
      expect(ar.roleDescription[r]).toBeTruthy();
    }
    expect(en.role.it_manager).toBe("IT Manager");
    expect(en.role.staff).toBe("Staff");
  });

  it("are the only roles used by the sample users", () => {
    for (const u of USERS) expect(ROLES).toContain(u.role);
  });
});

describe("role permissions", () => {
  it("lets only Admin manage users and settings", () => {
    for (const r of ROLES) {
      expect(hasPermission(r, "manage_users")).toBe(r === "admin");
      expect(hasPermission(r, "manage_settings")).toBe(r === "admin");
    }
  });

  it("limits Staff to creating tickets and viewing their own", () => {
    expect(ROLE_PERMISSIONS.staff).toEqual(["view_own_tickets", "create_tickets"]);
  });

  it("does not give Technicians report or assignment administration", () => {
    expect(hasPermission("technician", "resolve_tickets")).toBe(true);
    expect(hasPermission("technician", "view_reports")).toBe(false);
    expect(hasPermission("technician", "assign_tickets")).toBe(false);
  });

  it("lets Admin and IT Manager assign tickets and view reports", () => {
    for (const r of ["admin", "it_manager"] as const) {
      expect(hasPermission(r, "assign_tickets")).toBe(true);
      expect(hasPermission(r, "view_reports")).toBe(true);
    }
  });
});

describe("Settings permission table", () => {
  it("reads from the same matrix as the server checks", () => {
    expect(can("it_manager", "assignTickets")).toBe(true);
    expect(can("technician", "assignTickets")).toBe(false);
    expect(can("staff", "viewReports")).toBe(false);
    expect(can("staff", "viewAllTickets")).toBe(false);
    expect(can("technician", "viewAllTickets")).toBe(false);
    expect(can("technician", "resolveTickets")).toBe(true);
    for (const r of ROLES) expect(can(r, "createTickets")).toBe(true);
  });

  it("gives Admin every permission", () => {
    for (const p of PERMISSIONS) expect(can("admin", p)).toBe(true);
  });

  it("has an English and Arabic label for every permission", () => {
    for (const p of PERMISSIONS) {
      expect(en.settings.perms[p]).toBeTruthy();
      expect(ar.settings.perms[p]).toBeTruthy();
    }
  });
});
