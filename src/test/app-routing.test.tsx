import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, rootRouteId } from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "@/types/desk";

const auth = vi.hoisted(() => ({
  session: null as { access_token: string } | null,
  configured: true,
  error: null as Error | null,
  getSession: vi.fn(),
  role: "admin" as Role,
  missingProfile: false,
}));

vi.mock("@/data/auth", () => ({
  currentProfile: async () => (auth.missingProfile ? null : { role: auth.role }),
}));

vi.mock("@/data/supabase", () => ({
  isSupabaseConfigured: () => auth.configured,
  getSupabase: () => ({ auth: { getSession: auth.getSession } }),
}));

import { routeTree } from "@/routeTree.gen";

beforeEach(() => {
  auth.session = null;
  auth.configured = true;
  auth.error = null;
  auth.role = "admin";
  auth.missingProfile = false;
  auth.getSession.mockReset();
  auth.getSession.mockImplementation(async () => ({
    data: { session: auth.session },
    error: auth.error,
  }));
});

async function openPage(path: string) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: [path] }),
    isServer: false,
  });
  await router.load();
  return router;
}

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each([
    "/",
    "/reports",
    "/users",
    "/settings",
    "/tickets",
    "/tickets/new",
    "/assets",
    "/knowledge-base",
  ])("redirects unauthenticated access to %s to /login", async (path) => {
    const router = await openPage(path);
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.matches.at(-1)?.routeId).toBe("/login");
    expect(auth.getSession).toHaveBeenCalledOnce();
  });

  it("keeps /login public and outside the protected layout", async () => {
    const router = await openPage("/login");
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.matches.map((match) => match.routeId)).toEqual([rootRouteId, "/login"]);
    expect(auth.getSession).not.toHaveBeenCalled();
  });

  it.each(["/", "/reports", "/users", "/settings"])(
    "allows a session to reach %s",
    async (path) => {
      auth.session = { access_token: "test-session" };
      const router = await openPage(path);
      expect(router.state.location.pathname).toBe(path);
      expect(router.state.matches.some((match) => match.routeId === "/_authenticated")).toBe(true);
      expect(router.state.matches.at(-1)?.status).toBe("success");
    },
  );

  it("fails closed on a session error", async () => {
    auth.session = { access_token: "test-session" };
    auth.error = new Error("Session unavailable");
    expect((await openPage("/reports")).state.location.pathname).toBe("/login");
  });

  it.each(["/users", "/settings", "/reports", "/assets"])(
    "redirects staff from %s to /",
    async (path) => {
      auth.session = { access_token: "test-session" };
      auth.role = "staff";
      expect((await openPage(path)).state.location.pathname).toBe("/");
    },
  );

  it("allows a technician to load /assets", async () => {
    auth.session = { access_token: "test-session" };
    auth.role = "technician";
    const router = await openPage("/assets");
    expect(router.state.location.pathname).toBe("/assets");
    expect(router.state.matches.at(-1)?.status).toBe("success");
  });

  it.each(["/reports", "/users"])("allows IT Manager to load %s", async (path) => {
    auth.session = { access_token: "test-session" };
    auth.role = "it_manager";
    const router = await openPage(path);
    expect(router.state.location.pathname).toBe(path);
    expect(router.state.matches.at(-1)?.status).toBe("success");
  });

  it("redirects IT Manager from Settings to /", async () => {
    auth.session = { access_token: "test-session" };
    auth.role = "it_manager";
    expect((await openPage("/settings")).state.location.pathname).toBe("/");
  });

  it("redirects a session with no profile to /", async () => {
    auth.session = { access_token: "test-session" };
    auth.missingProfile = true;
    expect((await openPage("/users")).state.location.pathname).toBe("/");
  });

  it("keeps offline route matching working without granting unauthenticated access", async () => {
    auth.configured = false;
    const router = await openPage("/settings");
    expect(router.matchRoutes("/").at(-1)?.routeId).toBe("/_authenticated/");
    expect(router.state.location.pathname).toBe("/login");
    expect(auth.getSession).not.toHaveBeenCalled();
  });
});
