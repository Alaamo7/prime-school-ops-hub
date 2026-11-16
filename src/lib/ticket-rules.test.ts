import { describe, expect, it } from "vitest";
import { computeDueAt, isOverdue, metSla, summarizeTickets } from "./ticket-rules";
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

  it("summary counts resolved and closed together as resolved", () => {
    const s = summarizeTickets(
      [ticket({ status: "resolved" }), ticket({ status: "closed" }), ticket({ status: "open" })],
      at("2026-01-10T09:00:00.000Z"),
    );
    expect(s).toEqual({ total: 3, open: 1, inProgress: 0, resolved: 2, overdue: 0 });
  });
});
