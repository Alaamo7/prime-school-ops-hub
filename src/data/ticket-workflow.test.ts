import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "@/types/desk";

const state = vi.hoisted(() => ({
  role: "admin" as Role, userId: "admin", active: true, school: "school", technicianSchool: "school",
  technicianActive: true, technicianRole: true, stale: false,
  ticket: { id: "T-1", school_id: "school", requester_id: "staff", assignee_id: null as string | null, status: "open", resolved_at: null as string | null, updated_at: "2026-12-05T09:00:00Z" },
  patches: [] as Record<string, unknown>[], rpcCalls: [] as Record<string, unknown>[], eventFailure: false,
  handlers: [] as ((input: { data: unknown; context: unknown }) => Promise<unknown>)[],
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const chain = { middleware: () => chain, validator: () => chain, handler: (fn: (input: { data: unknown; context: unknown }) => Promise<unknown>) => { state.handlers.push(fn); return fn; } };
  return chain;
} }));
import "./service-desk";

const technicianId = "00000000-0000-4000-8000-000000000002";
function client() {
  return {
    rpc: async (name: string, args: Record<string, unknown>) => {
      if (name === "has_role") return { data: state.technicianRole, error: null };
      if (name !== "save_ticket_with_events") throw new Error(`Unexpected RPC ${name}`);
      state.rpcCalls.push(args);
      if (state.eventFailure) return { data: null, error: { message: "insert into ticket_events failed" } };
      if (state.stale || args["p_expected_updated_at"] !== state.ticket.updated_at) return { data: null, error: { message: "Ticket changed. Reload it before trying again." } };
      const patch = args["p_values"] as Record<string, unknown>;
      state.patches.push(patch);
      Object.assign(state.ticket, patch);
      return { data: { ...state.ticket }, error: null };
    },
    from: (table: string) => {
      const filters: Record<string, unknown> = {};
      let patch: Record<string, unknown> | null = null;
      const chain = {
        select: () => chain,
        eq: (key: string, value: unknown) => { filters[key] = value; return chain; },
        is: (key: string, value: unknown) => { filters[key] = value; return chain; },
        update: (value: Record<string, unknown>) => { patch = value; return chain; },
        single: async () => ({ data: table === "tickets" ? { ...state.ticket } : table === "user_roles" ? { role: state.role } :
          filters['id'] === technicianId ? (state.technicianActive && state.technicianSchool === filters['school_id'] ? { id: technicianId } : null) :
          { id: state.userId, school_id: state.school, active: state.active }, error: null }),
        maybeSingle: async () => {
          if (state.stale || filters['updated_at'] !== state.ticket.updated_at) return { data: null, error: null };
          if (patch) Object.assign(state.ticket, patch);
          return { data: { ...state.ticket }, error: null };
        },
      };
      return chain;
    },
  };
}
async function mutate(action: unknown) {
  const handler = state.handlers.at(-1);
  if (!handler) throw new Error("Missing mutation handler");
  return handler({ data: { ticketId: "T-1", expectedUpdatedAt: "2026-12-05T09:00:00Z", action }, context: { supabase: client(), userId: state.userId } });
}
beforeEach(() => {
  state.role = "admin"; state.userId = "admin"; state.active = true; state.school = "school";
  state.technicianSchool = "school"; state.technicianActive = true; state.technicianRole = true; state.stale = false;
  state.ticket = { id: "T-1", school_id: "school", requester_id: "staff", assignee_id: null, status: "open", resolved_at: null, updated_at: "2026-12-05T09:00:00Z" };
  state.patches = []; state.rpcCalls = []; state.eventFailure = false;
});
describe("ticket event recording", () => {
  it("saves assignment through the atomic event RPC with the expected prior state", async () => {
    await mutate({ type: "assign", technicianId });
    expect(state.rpcCalls[0]).toMatchObject({ p_ticket_id: "T-1", p_expected_status: "open", p_values: { assignee_id: technicianId, status: "in_progress" } });
    expect(state.rpcCalls[0]).not.toHaveProperty("p_expected_assignee_id");
  });
  it("records priority changes for staff-side roles", async () => {
    await expect(mutate({ type: "priority", priority: "critical" })).resolves.toMatchObject({ priority: "critical" });
  });
  it("denies staff priority changes", async () => {
    state.role = "staff"; state.userId = "staff";
    await expect(mutate({ type: "priority", priority: "critical" })).rejects.toThrow();
    expect(state.rpcCalls).toHaveLength(0);
  });
  it("returns an error instead of succeeding when the history insert fails", async () => {
    state.eventFailure = true;
    await expect(mutate({ type: "assign", technicianId })).rejects.toThrow("Could not save the ticket and its history.");
    expect(state.ticket.assignee_id).toBeNull();
  });
});
describe("authenticated ticket save boundary", () => {
  it("assigns an active technician and persists in_progress", async () => {
    await expect(mutate({ type: "assign", technicianId })).resolves.toMatchObject({ assignee_id: technicianId, status: "in_progress" });
    expect(state.patches[0]).toMatchObject({ assignee_id: technicianId, status: "in_progress" });
  });
  it.each(["staff", "technician"] as const)("denies %s assignment", async (role) => {
    state.role = role; state.userId = "staff";
    await expect(mutate({ type: "assign", technicianId })).rejects.toThrow();
    expect(state.patches).toHaveLength(0);
  });
  it("rejects cross-school technicians", async () => {
    state.technicianSchool = "other";
    await expect(mutate({ type: "assign", technicianId })).rejects.toThrow();
    expect(state.patches).toHaveLength(0);
  });
  it("rejects inactive technicians", async () => {
    state.technicianActive = false;
    await expect(mutate({ type: "assign", technicianId })).rejects.toThrow();
  });
  it("rejects a non-technician role", async () => {
    state.technicianRole = false;
    await expect(mutate({ type: "assign", technicianId })).rejects.toThrow();
  });
  it("denies staff status changes", async () => {
    state.role = "staff"; state.userId = "staff"; state.ticket.status = "in_progress";
    await expect(mutate({ type: "status", status: "resolved" })).rejects.toThrow();
    expect(state.patches).toHaveLength(0);
  });
  it("resolves, closes and reopens through persisted records", async () => {
    state.ticket.status = "in_progress";
    const resolved = await mutate({ type: "status", status: "resolved" });
    expect(resolved).toMatchObject({ status: "resolved", resolved_at: expect.any(String) });
    const handler = state.handlers.at(-1);
    if (!handler) throw new Error("Missing mutation handler");
    const update = (status: string) => handler({ data: { ticketId: "T-1", expectedUpdatedAt: state.ticket.updated_at, action: { type: "status", status } }, context: { supabase: client(), userId: state.userId } });
    await expect(update("closed")).resolves.toMatchObject({ status: "closed", resolved_at: expect.any(String) });
    await expect(update("in_progress")).resolves.toMatchObject({ status: "in_progress", resolved_at: null });
  });
  it("rejects a stale version without overwriting a ticket", async () => {
    state.stale = true;
    await expect(mutate({ type: "assign", technicianId })).rejects.toThrow("Ticket changed");
    expect(state.ticket.status).toBe("open");
  });
  it("denies cross-school and inactive callers", async () => {
    state.school = "other";
    await expect(mutate({ type: "assign", technicianId })).rejects.toThrow();
    state.school = "school"; state.active = false;
    await expect(mutate({ type: "assign", technicianId })).rejects.toThrow();
  });
});