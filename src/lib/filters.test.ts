import { describe, expect, it } from "vitest";

import { ASSETS } from "@/data/mock/assets";
import { buildSampleTickets } from "@/data/mock/tickets";
import { USERS } from "@/data/mock/users";
import {
  ALL_VALUE,
  compareValues,
  filterAssets,
  filterTickets,
  normalizeSearch,
  PRIORITY_RANK,
  STATUS_RANK,
  type TicketFilters,
} from "./filters";

const seed = Date.UTC(2026, 10, 27, 9);
const tickets = buildSampleTickets(seed);
const name = (id: string) => USERS.find((u) => u.id === id)?.name ?? "";
const none: TicketFilters = {
  query: "",
  status: ALL_VALUE,
  priority: ALL_VALUE,
  category: ALL_VALUE,
  department: ALL_VALUE,
};

describe("ticket filters", () => {
  it("return every ticket when no filter is set", () => {
    expect(filterTickets(tickets, none, name, seed)).toHaveLength(tickets.length);
  });

  it("filter by status, priority, category and department", () => {
    const byStatus = filterTickets(tickets, { ...none, status: "pending" }, name, seed);
    expect(byStatus.length).toBeGreaterThan(0);
    expect(byStatus.every((t) => t.status === "pending")).toBe(true);

    const byPriority = filterTickets(tickets, { ...none, priority: "critical" }, name, seed);
    expect(byPriority.every((t) => t.priority === "critical")).toBe(true);

    const byCategory = filterTickets(tickets, { ...none, category: "network" }, name, seed);
    expect(byCategory.every((t) => t.categoryId === "network")).toBe(true);

    const byDept = filterTickets(tickets, { ...none, department: "finance" }, name, seed);
    expect(byDept.every((t) => t.departmentId === "finance")).toBe(true);
  });

  it("combine filters with AND", () => {
    const r = filterTickets(tickets, { ...none, status: "open", priority: "high" }, name, seed);
    expect(r.every((t) => t.status === "open" && t.priority === "high")).toBe(true);
  });

  it("search by ticket id, subject and requester name, ignoring case and spaces around", () => {
    const first = tickets[0]!;
    expect(
      filterTickets(tickets, { ...none, query: `  ${first.id.toLowerCase()} ` }, name, seed).map(
        (t) => t.id,
      ),
    ).toContain(first.id);
    expect(
      filterTickets(
        tickets,
        { ...none, query: first.subject.slice(0, 8).toUpperCase() },
        name,
        seed,
      ).length,
    ).toBeGreaterThan(0);
    const requester = name(first.requesterId);
    expect(
      filterTickets(tickets, { ...none, query: requester }, name, seed).some(
        (t) => t.id === first.id,
      ),
    ).toBe(true);
  });

  it("return nothing for a search that matches nothing", () => {
    expect(filterTickets(tickets, { ...none, query: "zzzz-no-such" }, name, seed)).toEqual([]);
  });

  it("the overdue pseudo status keeps only active tickets past their due date", () => {
    const later = seed + 1000 * 3_600_000 * 24; // far in the future: every active ticket is late
    const r = filterTickets(tickets, { ...none, status: "overdue" }, name, later);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((t) => ["open", "in_progress", "pending"].includes(t.status))).toBe(true);
    expect(filterTickets(tickets, { ...none, status: "overdue" }, name, 0)).toEqual([]);
  });
});

describe("sorting", () => {
  it("orders numbers numerically, not as text", () => {
    expect(compareValues(2, 10, "asc", "en")).toBeLessThan(0);
    expect(compareValues(2, 10, "desc", "en")).toBeGreaterThan(0);
  });

  it("orders text with the locale", () => {
    expect(compareValues("apple", "banana", "asc", "en")).toBeLessThan(0);
    expect(compareValues("apple", "banana", "desc", "en")).toBeGreaterThan(0);
  });

  it("ranks priorities and statuses in a sensible order", () => {
    expect(PRIORITY_RANK.critical).toBeGreaterThan(PRIORITY_RANK.high);
    expect(PRIORITY_RANK.low).toBe(0);
    expect(STATUS_RANK.open).toBeLessThan(STATUS_RANK.pending);
    expect(STATUS_RANK.resolved).toBeLessThan(STATUS_RANK.closed);
  });
});

describe("asset filters", () => {
  const none2 = { query: "", category: ALL_VALUE, status: ALL_VALUE, department: ALL_VALUE };

  it("return all assets with no filter", () => {
    expect(filterAssets(ASSETS, none2)).toHaveLength(ASSETS.length);
  });

  it("filter by status and by search on tag, name, serial, brand or model", () => {
    const inRepair = filterAssets(ASSETS, { ...none2, status: "in_repair" });
    expect(inRepair.every((a) => a.status === "in_repair")).toBe(true);
    const a = ASSETS[0]!;
    expect(filterAssets(ASSETS, { ...none2, query: a.serialNumber.toLowerCase() })).toContainEqual(
      a,
    );
    expect(filterAssets(ASSETS, { ...none2, query: a.brand.toUpperCase() })).toContainEqual(a);
    expect(filterAssets(ASSETS, { ...none2, query: "no-such-asset-xyz" })).toEqual([]);
  });
});

describe("search folding", () => {
  it("folds Arabic letter variants so common spellings still match", () => {
    expect(normalizeSearch("أحمد")).toBe(normalizeSearch("احمد"));
    expect(normalizeSearch("إدارة")).toBe(normalizeSearch("اداره"));
    expect(normalizeSearch("مُستشفى")).toBe(normalizeSearch("مستشفي"));
  });

  it("finds an Arabic ticket subject typed with a ta-marbuta as ha", () => {
    const hit = filterTickets(tickets, { ...none, query: "طابعه معمل التطوير" }, name, seed);
    expect(hit.map((t) => t.subject)).toContain("طابعة معمل التطوير لا تستجيب");
  });

  it("still matches Latin text case-insensitively", () => {
    const hit = filterTickets(tickets, { ...none, query: "WI-FI" }, name, seed);
    expect(hit.length).toBeGreaterThan(0);
  });
});
