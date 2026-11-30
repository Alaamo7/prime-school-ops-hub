import { describe, expect, it } from "vitest";

import { ar } from "@/i18n/ar";
import { en } from "@/i18n/en";
import { USERS } from "@/data/mock/users";
import { can, PERMISSIONS, ROLES } from "./permissions";

describe("roles", () => {
  it("are exactly Admin, IT Manager, Technician and Staff", () => {
    expect(ROLES).toEqual(["admin", "it_manager", "technician", "staff"]);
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

describe("permission table (descriptive only, not enforced yet)", () => {
  it("lets only Admin manage users and settings", () => {
    for (const r of ROLES) {
      expect(can(r, "manageUsers")).toBe(r === "admin");
      expect(can(r, "manageSettings")).toBe(r === "admin");
    }
  });

  it("lets Admin and IT Manager assign tickets and view reports, not Technician or Staff", () => {
    expect(can("it_manager", "assignTickets")).toBe(true);
    expect(can("it_manager", "viewReports")).toBe(true);
    expect(can("technician", "assignTickets")).toBe(false);
    expect(can("staff", "assignTickets")).toBe(false);
    expect(can("staff", "viewReports")).toBe(false);
  });

  it("lets every role create tickets but Staff cannot view all tickets or resolve", () => {
    for (const r of ROLES) expect(can(r, "createTickets")).toBe(true);
    expect(can("staff", "viewAllTickets")).toBe(false);
    expect(can("staff", "resolveTickets")).toBe(false);
    expect(can("technician", "resolveTickets")).toBe(true);
  });

  it("gives Admin every permission", () => {
    for (const p of Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]) {
      expect(can("admin", p)).toBe(true);
    }
  });

  it("has an English and Arabic label for every permission", () => {
    for (const p of Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]) {
      expect(en.settings.perms[p]).toBeTruthy();
      expect(ar.settings.perms[p]).toBeTruthy();
    }
  });
});
