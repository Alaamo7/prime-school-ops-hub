import { describe, expect, it } from "vitest";
import { SLA_HOURS } from "@/data/mock/reference";
import { computeDueAt, isOverdue, metSla, resolutionHours, summarizeTickets } from "./ticket-rules";
import type { Ticket } from "@/types/desk";

const created = "2026-01-10T08:00:00.000Z";
const at = (iso: string) => new Date(iso).getTime();

function ticket(partial: Partial<Ticket>): Ticket {
  return {
    id: "TCK-1",
    schoolId: "sch-001",
    subject: "s",
    description: "d",
    requesterId: "u07",
    departmentId: "science",
    locationId: "sci-lab3",
    categoryId: "hardware",
    priority: "medium",
    status: "open",
    assigneeId: null,
    assetId: null,
    createdAt: created,
    updatedAt: created,
    dueAt: computeDueAt(created, "medium"),
    resolvedAt: null,
    ...partial,
  };
}

describe("ticket rules", () => {
  it("critical tickets are due 4 hours after creation", () => {
    expect(computeDueAt(created, "critical")).toBe("2026-01-10T12:00:00.000Z");
  });

  it("low tickets are due 72 hours after creation", () => {
    expect(computeDueAt(created, "low")).toBe("2026-01-13T08:00:00.000Z");
  });

  it("an active ticket past its due date is overdue", () => {
    expect(isOverdue(ticket({ status: "in_progress" }), at("2026-01-11T09:00:00.000Z"))).toBe(true);
  });

  it("a resolved ticket past its due date is not overdue", () => {
    expect(isOverdue(ticket({ status: "resolved" }), at("2026-01-11T09:00:00.000Z"))).toBe(false);
  });

  it("an active ticket before its due date is not overdue", () => {
    expect(isOverdue(ticket({ status: "open" }), at("2026-01-10T20:00:00.000Z"))).toBe(false);
  });

  it("resolution after the due date misses the SLA", () => {
    expect(metSla(ticket({ resolvedAt: "2026-01-11T09:00:00.000Z" }))).toBe(false);
    expect(metSla(ticket({ resolvedAt: "2026-01-10T09:00:00.000Z" }))).toBe(true);
  });

  it("summary counts resolved and closed separately and includes pending", () => {
    const s = summarizeTickets(
      [ticket({ status: "resolved" }), ticket({ status: "closed" }), ticket({ status: "open" })],
      at("2026-01-10T09:00:00.000Z"),
    );
    expect(s).toEqual({
      total: 3,
      open: 1,
      inProgress: 0,
      pending: 0,
      resolved: 1,
      closed: 1,
      overdue: 0,
    });
  });
});

describe("ticket rules: more cases", () => {
  it("due dates follow the configured SLA hours for every priority", () => {
    for (const p of ["critical", "high", "medium", "low"] as const) {
      const due = new Date(computeDueAt(created, p)).getTime();
      expect((due - new Date(created).getTime()) / 3_600_000).toBe(SLA_HOURS[p].resolution);
    }
  });

  it("pending tickets are still active, so they can become overdue", () => {
    expect(isOverdue(ticket({ status: "pending" }), at("2026-01-11T09:00:00.000Z"))).toBe(true);
  });

  it("a closed ticket is never overdue", () => {
    expect(isOverdue(ticket({ status: "closed" }), at("2026-02-01T00:00:00.000Z"))).toBe(false);
  });

  it("a ticket is not overdue at exactly its due time, only after it", () => {
    const due = at(computeDueAt(created, "medium"));
    expect(isOverdue(ticket({ status: "open" }), due)).toBe(false);
    expect(isOverdue(ticket({ status: "open" }), due + 1)).toBe(true);
  });

  it("resolving exactly at the due time still meets the SLA", () => {
    expect(metSla(ticket({ resolvedAt: computeDueAt(created, "medium") }))).toBe(true);
  });

  it("an unresolved ticket never meets the SLA", () => {
    expect(metSla(ticket({ resolvedAt: null }))).toBe(false);
  });

  it("resolution time is null until resolved, then hours between creation and resolution", () => {
    expect(resolutionHours(ticket({}))).toBeNull();
    expect(resolutionHours(ticket({ resolvedAt: "2026-01-10T11:30:00.000Z" }))).toBe(3.5);
  });

  it("summary of an empty list is all zeros", () => {
    expect(summarizeTickets([], 0)).toEqual({
      total: 0,
      open: 0,
      inProgress: 0,
      pending: 0,
      resolved: 0,
      closed: 0,
      overdue: 0,
    });
  });
});
