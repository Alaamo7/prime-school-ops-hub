import { describe, expect, it } from "vitest";
import type { Role, TicketStatus } from "@/types/desk";
import { canAssignTicket, canViewTicket, transitionPatch, validNextStatuses } from "./ticket-rules";

const now = "2026-12-05T10:00:00.000Z";
const ticket = { status: "in_progress" as TicketStatus, assigneeId: "tech", resolvedAt: null as string | null };

describe("ticket transition rules", () => {
  it.each([
    ["open", ["in_progress"]],
    ["in_progress", ["pending", "resolved"]],
    ["pending", ["in_progress", "resolved"]],
    ["resolved", ["closed", "in_progress"]],
    ["closed", ["in_progress"]],
  ] as const)("allows only the defined next states from %s", (status, expected) => {
    expect(validNextStatuses("admin", "admin", { ...ticket, status })).toEqual(expected);
  });
  it("rejects invalid direct open to resolved", () => {
    expect(() => transitionPatch("admin", "admin", { ...ticket, status: "open" }, "resolved", now)).toThrow();
  });
  it("sets resolved_at when resolving", () => {
    expect(transitionPatch("technician", "tech", ticket, "resolved", now)).toEqual({ status: "resolved", resolved_at: now, updated_at: now });
  });
  it("closing preserves resolved_at and updates updated_at only", () => {
    expect(transitionPatch("admin", "admin", { ...ticket, status: "resolved", resolvedAt: now }, "closed", now)).toEqual({ status: "closed", resolved_at: now, updated_at: now });
  });
  it.each(["resolved", "closed"] as const)("reopening %s clears resolved_at", (status) => {
    expect(transitionPatch("it_manager", "manager", { ...ticket, status, resolvedAt: now }, "in_progress", now).resolved_at).toBeNull();
  });
  it("requires assignment before starting an open ticket", () => {
    expect(() => transitionPatch("admin", "admin", { ...ticket, status: "open", assigneeId: null }, "in_progress", now)).toThrow();
  });
});

describe("ticket permissions", () => {
  it.each(["admin", "it_manager"] as const)("%s may assign and reopen a closed ticket", (role) => {
    expect(canAssignTicket(role)).toBe(true);
    expect(validNextStatuses(role, "manager", { ...ticket, status: "closed" })).toEqual(["in_progress"]);
  });
  it("staff cannot assign or change status, even on their own ticket", () => {
    expect(canAssignTicket("staff")).toBe(false);
    expect(validNextStatuses("staff", "staff", ticket)).toEqual([]);
    expect(() => transitionPatch("staff", "staff", ticket, "resolved", now)).toThrow();
  });
  it("technicians cannot assign or update another technician's ticket", () => {
    expect(canAssignTicket("technician")).toBe(false);
    expect(validNextStatuses("technician", "other", ticket)).toEqual([]);
  });
  it("technicians can update only their assignment but cannot reopen closed tickets", () => {
    expect(validNextStatuses("technician", "tech", ticket)).toEqual(["pending", "resolved"]);
    expect(validNextStatuses("technician", "tech", { ...ticket, status: "closed" })).toEqual([]);
  });
  it.each([
    ["staff", "requester", true], ["staff", "other", false],
    ["technician", "tech", true], ["technician", "other", false],
    ["admin", "other", true], ["it_manager", "other", true],
  ] satisfies [Role, string, boolean][])("%s ticket visibility for %s", (role, userId, expected) => {
    expect(canViewTicket(role, userId, { requesterId: "requester", assigneeId: "tech" })).toBe(expected);
  });
});