import { describe, expect, it } from "vitest";

import { TICKET_CATEGORIES } from "@/data/mock/reference";
import { USERS } from "@/data/mock/users";
import type { Ticket } from "@/types/desk";
import {
  avgResolutionHours,
  countByCategory,
  monthlyVolume,
  parseMonthKey,
  resolutionRatePct,
  slaCompliancePct,
  technicianStats,
} from "./report-stats";

function tk(p: Partial<Ticket>): Ticket {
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
    createdAt: "2026-11-10T08:00:00.000Z",
    updatedAt: "2026-11-10T08:00:00.000Z",
    dueAt: "2026-11-11T08:00:00.000Z",
    resolvedAt: null,
    ...p,
  };
}

describe("report statistics", () => {
  it("return zeros for an empty ticket list instead of NaN", () => {
    expect(slaCompliancePct([])).toBe(0);
    expect(avgResolutionHours([])).toBe(0);
    expect(resolutionRatePct([])).toBe(0);
  });

  it("compute SLA compliance over completed tickets only", () => {
    const tickets = [
      tk({ status: "resolved", resolvedAt: "2026-11-10T20:00:00.000Z" }), // on time
      tk({ status: "closed", resolvedAt: "2026-11-12T08:00:00.000Z" }), // late
      tk({ status: "open" }), // not completed, ignored
    ];
    expect(slaCompliancePct(tickets)).toBe(50);
  });

  it("compute average resolution hours and resolution rate", () => {
    const tickets = [
      tk({ status: "resolved", resolvedAt: "2026-11-10T10:00:00.000Z" }), // 2 h
      tk({ status: "closed", resolvedAt: "2026-11-10T14:00:00.000Z" }), // 6 h
      tk({ status: "open" }),
      tk({ status: "pending" }),
    ];
    expect(avgResolutionHours(tickets)).toBe(4);
    expect(resolutionRatePct(tickets)).toBe(50);
  });

  it("ignores a stale resolved_at on an active ticket for SLA and averages", () => {
    const tickets = [tk({ status: "in_progress", resolvedAt: "2026-11-10T10:00:00Z" }), tk({ status: "closed", resolvedAt: "2026-11-10T14:00:00Z" })];
    expect(avgResolutionHours(tickets)).toBe(6);
    expect(slaCompliancePct(tickets)).toBe(100);
    expect(resolutionRatePct(tickets)).toBe(50);
  });

  it("count tickets per category, most frequent first", () => {
    const tickets = [
      tk({ categoryId: "network" }),
      tk({ categoryId: "network" }),
      tk({ categoryId: "printing" }),
    ];
    const r = countByCategory(tickets, TICKET_CATEGORIES);
    expect(r[0]).toEqual({ id: "network", count: 2 });
    expect(r[1]).toEqual({ id: "printing", count: 1 });
    expect(r).toHaveLength(TICKET_CATEGORIES.length);
  });

  it("report technician workload and show null average when nothing is completed", () => {
    // Two technicians defined here, so the test does not depend on how many the sample users has.
    const base = USERS.find((u) => u.role === "technician")!;
    const first = { ...base, id: "tech-a", name: "Tech A" };
    const second = { ...base, id: "tech-b", name: "Tech B" };
    const techs = [first, second];
    const tickets = [
      tk({ assigneeId: first.id, status: "in_progress" }),
      tk({ assigneeId: first.id, status: "resolved", resolvedAt: "2026-11-10T12:00:00.000Z" }),
    ];
    const stats = technicianStats(
      tickets,
      [...USERS, ...techs],
      Date.parse("2026-11-20T00:00:00Z"),
    );
    expect(stats).toHaveLength(USERS.filter((u) => u.role === "technician").length + techs.length);
    const a = stats.find((s) => s.user.id === first.id)!;
    expect(a).toMatchObject({ active: 1, resolved: 1, overdue: 1, avg: 4 });
    const b = stats.find((s) => s.user.id === second.id)!;
    expect(b).toMatchObject({ active: 0, resolved: 0, overdue: 0, avg: null });
  });
});

describe("monthly volume", () => {
  const now = new Date("2026-11-27T10:00:00Z");

  it("covers the last six months ending with the current month", () => {
    const m = monthlyVolume([], now, "Africa/Cairo");
    expect(m.map((x) => x.key)).toEqual([
      "2026-06",
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
    ]);
  });

  it("crosses the year boundary correctly", () => {
    const m = monthlyVolume([], new Date("2026-02-10T10:00:00Z"), "UTC", 4);
    expect(m.map((x) => x.key)).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
  });

  it("counts only real tickets, with zero for empty months (no invented history)", () => {
    const m = monthlyVolume(
      [
        tk({
          createdAt: "2026-11-05T08:00:00Z",
          resolvedAt: "2026-11-06T08:00:00Z",
          status: "resolved",
        }),
        tk({ createdAt: "2026-10-20T08:00:00Z" }),
      ],
      now,
      "Africa/Cairo",
    );
    expect(m.find((x) => x.key === "2026-11")).toMatchObject({ created: 1, resolved: 1 });
    expect(m.find((x) => x.key === "2026-10")).toMatchObject({ created: 1, resolved: 0 });
    expect(m.find((x) => x.key === "2026-08")).toMatchObject({ created: 0, resolved: 0 });
  });

  it("uses the school time zone for month boundaries", () => {
    // 22:30 UTC on 31 Oct is already 1 Nov in Cairo (UTC+2).
    const m = monthlyVolume([tk({ createdAt: "2026-10-31T22:30:00Z" })], now, "Africa/Cairo");
    expect(m.find((x) => x.key === "2026-11")!.created).toBe(1);
    expect(m.find((x) => x.key === "2026-10")!.created).toBe(0);
  });

  it("parses month keys", () => {
    expect(parseMonthKey("2026-11")).toEqual([2026, 11]);
  });
});
