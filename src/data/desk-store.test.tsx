import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { computeDueAt } from "@/lib/ticket-rules";
import { DeskStoreProvider, useDesk, type NewAssetInput, type NewTicketInput } from "./desk-store";

const seedTime = Date.UTC(2026, 10, 27, 9);
const wrapper = ({ children }: { children: ReactNode }) => (
  <DeskStoreProvider seedTime={seedTime}>{children}</DeskStoreProvider>
);

const ticketInput: NewTicketInput = {
  subject: "Printer jam",
  description: "Paper jam message but nothing is stuck.",
  categoryId: "printing",
  priority: "high",
  departmentId: "arabic",
  locationId: "main-1",
  requesterId: "u09",
  assetId: null,
};

const assetInput: NewAssetInput = {
  tag: "TEST-001",
  name: "Test laptop",
  categoryId: "computers",
  brand: "Acme",
  model: "X1",
  serialNumber: "SN-1",
  departmentId: "it",
  locationId: "comp-lab-a",
  assignedUserId: null,
  status: "in_stock",
};

describe("desk store (in memory)", () => {
  it("creates an open, unassigned ticket with an SLA due date and an activity entry", () => {
    const { result } = renderHook(() => useDesk(), { wrapper });
    const before = result.current.tickets.length;
    const beforeActivity = result.current.activity.length;
    let created!: ReturnType<typeof result.current.createTicket>;
    act(() => {
      created = result.current.createTicket(ticketInput);
    });
    expect(result.current.tickets).toHaveLength(before + 1);
    expect(result.current.tickets[0]).toEqual(created);
    expect(created).toMatchObject({ status: "open", assigneeId: null, resolvedAt: null });
    expect(created.dueAt).toBe(computeDueAt(created.createdAt, "high"));
    expect(result.current.activity).toHaveLength(beforeActivity + 1);
    expect(result.current.activity[0]).toMatchObject({ ticketId: created.id, type: "created" });
  });

  it("gives every new ticket a different, increasing number, even in the same tick", () => {
    const { result } = renderHook(() => useDesk(), { wrapper });
    const ids: string[] = [];
    act(() => {
      for (let i = 0; i < 3; i++) ids.push(result.current.createTicket(ticketInput).id);
    });
    expect(new Set(ids).size).toBe(3);
    const nums = ids.map((id) => Number(id.replace("TCK-", "")));
    expect(nums[1]).toBe(nums[0]! + 1);
    expect(nums[2]).toBe(nums[1]! + 1);
    const all = result.current.tickets.map((t) => t.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it("gives every new asset a different ID even when added in the same millisecond", () => {
    const { result } = renderHook(() => useDesk(), { wrapper });
    const ids: string[] = [];
    act(() => {
      for (let i = 0; i < 3; i++) ids.push(result.current.createAsset(assetInput).id);
    });
    expect(new Set(ids).size).toBe(3);
    const all = result.current.assets.map((a) => a.id);
    expect(new Set(all).size).toBe(all.length);
    expect(result.current.assets[0]!.tag).toBe("TEST-001");
  });

  it("does NOT persist: a fresh provider starts from the sample data again (known limitation)", () => {
    const first = renderHook(() => useDesk(), { wrapper });
    const baseline = first.result.current.tickets.length;
    act(() => {
      first.result.current.createTicket(ticketInput);
    });
    expect(first.result.current.tickets).toHaveLength(baseline + 1);
    first.unmount();
    const second = renderHook(() => useDesk(), { wrapper });
    expect(second.result.current.tickets).toHaveLength(baseline);
  });

  it("throws a clear error when used outside the provider", () => {
    expect(() => renderHook(() => useDesk())).toThrow(/DeskStoreProvider/);
  });
});
