import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "@/types/desk";

const state = vi.hoisted(() => ({
  role: "staff" as Role,
  missingRole: false,
  requested: [] as { table: string; fields: string }[],
  rpc: vi.fn(),
  signOut: vi.fn(async () => ({ error: null })),
}));

vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = { middleware: () => chain, validator: () => chain, handler: (handler: (input: unknown) => unknown) => handler };
    return chain;
  },
}));

vi.mock("./supabase", () => {
  const profile = {
    id: "user-1",
    school_id: "school-1",
    full_name: "Example User",
    email: "user@example.test",
    active: true,
    role: "admin",
    department_id: null,
    job_title_en: "",
    job_title_ar: "",
  };
  const client = {
    auth: {
      signInWithPassword: async () => ({
        data: {
          user: { id: "user-1" },
          session: { access_token: "access-token", refresh_token: "refresh-token" },
        },
        error: null,
      }),
      getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }),
      signOut: state.signOut,
    },
    rpc: state.rpc,
    from: (table: string) => {
      const query = {
        select: (fields: string) => {
          state.requested.push({ table, fields });
          return query;
        },
        eq: () => query,
        order: () => query,
        limit: () => query,
        single: async () => ({
          data: table === "profiles" ? profile : state.missingRole ? null : { role: state.role },
          error: null,
        }),
        then: (resolve: (value: unknown) => unknown) =>
          resolve({
            data:
              table === "profiles"
                ? [profile, { ...profile, id: "user-2" }]
                : table === "user_roles"
                  ? [{ user_id: "user-1", role: state.role }]
                  : [],
            error: null,
          }),
      };
      return query;
    },
  };
  return { getSupabase: () => client, getSupabaseForAccessToken: () => client };
});

import { currentProfile, signIn } from "./auth";
import { loadServiceDesk } from "./service-desk";

beforeEach(() => {
  state.role = "staff";
  state.missingRole = false;
  state.requested = [];
  state.signOut.mockClear();
  state.rpc.mockReset();
  state.rpc.mockImplementation(async (name: string, args?: { _role: Role }) => ({
    data:
      name === "ticket_participant_names"
        ? [{ user_id: "user-2", full_name: "Ticket Requester" }]
        : args?._role === "technician",
    error: null,
  }));
});

describe("user_roles compatibility", () => {
  it.each(["admin", "it_manager", "technician", "staff"] as const)(
    "loads %s from user_roles for sign-in and current profile",
    async (role) => {
      state.role = role;
      expect(
        (await signIn({ data: { email: "user@example.test", password: "example-password" } })).role,
      ).toBe(role);
      expect((await currentProfile({ data: { accessToken: "example-access-token" } }))?.role).toBe(
        role,
      );
      expect(state.requested.filter((q) => q.table === "user_roles")).toHaveLength(2);
      expect(
        state.requested
          .filter((q) => q.table === "profiles")
          .every((q) => !q.fields.split(",").includes("role")),
      ).toBe(true);
    },
  );

  it("rejects sign-in and current profile when the role row is missing instead of using profiles.role", async () => {
    state.missingRole = true;
    await expect(
      signIn({ data: { email: "user@example.test", password: "example-password" } }),
    ).rejects.toThrow("Account is inactive or has no service desk profile.");
    expect(state.signOut).toHaveBeenCalledOnce();
    expect(await currentProfile({ data: { accessToken: "example-access-token" } })).toBeNull();
    await expect(
      loadServiceDesk({ data: { accessToken: "example-access-token" } }),
    ).rejects.toThrow("You do not have permission for this operation.");
  });

  it("uses Staff permissions even when a stale profile says admin", async () => {
    const snapshot = await loadServiceDesk({ data: { accessToken: "example-access-token" } });
    expect(snapshot.users).toEqual([]);
    expect(state.rpc).toHaveBeenCalledWith("ticket_participant_names");
    expect(snapshot.directory).toEqual([{ id: "user-2", name: "Ticket Requester" }]);
  });

  it("loads IT Manager directory roles through the existing helper when RLS hides other role rows", async () => {
    state.role = "it_manager";
    const snapshot = await loadServiceDesk({ data: { accessToken: "example-access-token" } });
    expect(snapshot.users.map((u) => u.role)).toEqual(["it_manager", "technician"]);
    expect(state.rpc).toHaveBeenCalledWith("has_role", { _user_id: "user-2", _role: "technician" });
  });

  it.each(["staff", "technician", "it_manager", "admin"] as const)(
    "requests participant names only when %s lacks view_users",
    async (role) => {
      state.role = role;
      const snapshot = await loadServiceDesk({ data: { accessToken: "example-access-token" } });
      const calls = state.rpc.mock.calls.filter(([name]) => name === "ticket_participant_names");
      expect(calls).toHaveLength(role === "staff" || role === "technician" ? 1 : 0);
      expect(snapshot.directory).toEqual(
        role === "staff" || role === "technician"
          ? [{ id: "user-2", name: "Ticket Requester" }]
          : [],
      );
    },
  );

  it("propagates a participant directory error", async () => {
    state.rpc.mockResolvedValue({ data: null, error: new Error("Directory unavailable") });
    await expect(
      loadServiceDesk({ data: { accessToken: "example-access-token" } }),
    ).rejects.toThrow("Directory unavailable");
  });
});
