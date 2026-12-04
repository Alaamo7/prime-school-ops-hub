import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Role, Ticket, User } from "@/types/desk";
import type { ServiceDeskSnapshot } from "@/data/service-desk";

const state = vi.hoisted(() => ({
  profile: null as User | null,
  snapshot: null as ServiceDeskSnapshot | null,
}));
vi.mock("@/data/auth", () => ({ currentProfile: async () => state.profile }));
vi.mock("@/data/supabase", () => ({
  isSupabaseConfigured: () => true,
  getSupabase: () => ({
    auth: {
      getSession: async () => ({
        data: { session: { access_token: "fixture-access-token-long" } },
        error: null,
      }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
  }),
}));
vi.mock("@/data/service-desk", () => ({
  loadServiceDesk: async () => state.snapshot,
  createTicketRecord: vi.fn(),
  createAssetRecord: vi.fn(),
}));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  useRouterState: () => "/tickets",
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

import { AppSidebar } from "@/components/layout/AppSidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DeskStoreProvider, lookup, useDesk } from "@/data/desk-store";
import { I18nProvider } from "@/i18n/I18nProvider";
import { Route as AssetsRoute } from "@/routes/_authenticated.assets";
import { Route } from "@/routes/_authenticated.tickets.index";

const person = (id: string, name: string, role: Role): User => ({
  id,
  name,
  role,
  schoolId: "school-1",
  email: `${id}@example.invalid`,
  departmentId: "",
  jobTitle: { en: "Staff", ar: "موظف" },
  active: true,
});
const ticket: Ticket = {
  id: "T-1",
  schoolId: "school-1",
  subject: "Printer needs repair",
  description: "Printer cannot print",
  requesterId: "requester-1",
  assigneeId: "assignee-1",
  departmentId: "",
  locationId: "",
  categoryId: "",
  priority: "low",
  status: "open",
  assetId: null,
  createdAt: "2026-12-03T07:00:00Z",
  updatedAt: "2026-12-03T07:00:00Z",
  dueAt: "2026-12-10T07:00:00Z",
  resolvedAt: null,
};
function RoleReadout() {
  const { role } = useDesk();
  return <output aria-label="Current role">{role}</output>;
}
function RefreshDesk() {
  const { refresh, users } = useDesk();
  return (
    <>
      <button onClick={() => void refresh()}>Refresh</button>
      <output aria-label="Loaded user">{users[0]?.name}</output>
    </>
  );
}
function mount(children: React.ReactNode) {
  return render(
    <I18nProvider initialLang="en">
      <DeskStoreProvider>{children}</DeskStoreProvider>
    </I18nProvider>,
  );
}
beforeEach(() => {
  state.profile = person("caller", "Caller", "staff");
  state.snapshot = { users: [], directory: [], tickets: [], assets: [], activity: [] };
});
afterEach(cleanup);

describe("Permission-based sidebar", () => {
  it.each([
    { role: "staff", reports: false, users: false, settings: false, assets: false },
    { role: "technician", reports: false, users: false, settings: false, assets: true },
    { role: "it_manager", reports: true, users: true, settings: false, assets: true },
    { role: "admin", reports: true, users: true, settings: true, assets: true },
  ] as const)(
    "shows the permitted navigation for $role",
    async ({ role, reports, users, settings, assets }) => {
      state.profile = person("caller", "Caller", role);
      mount(
        <SidebarProvider>
          <AppSidebar />
          <RoleReadout />
        </SidebarProvider>,
      );
      await waitFor(() => expect(screen.getByLabelText("Current role")).toHaveTextContent(role));
      for (const [label, visible] of [
        ["Reports", reports],
        ["User Management", users],
        ["Settings", settings],
      ] as const) {
        expect(Boolean(screen.queryByRole("link", { name: label }))).toBe(visible);
      }
      expect(Boolean(screen.queryByRole("link", { name: "Assets" }))).toBe(assets);
      expect(screen.getByRole("link", { name: "Tickets" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
      expect(Boolean(screen.queryByText("Administration"))).toBe(reports || users || settings);
    },
  );
});

describe("Assets permission", () => {
  it.each([
    { role: "staff", visible: false },
    { role: "technician", visible: true },
  ] as const)(
    "shows the Assets nav item for $role only when view_assets is granted",
    async ({ role, visible }) => {
      state.profile = person("caller", "Caller", role);
      mount(
        <SidebarProvider>
          <AppSidebar />
          <RoleReadout />
        </SidebarProvider>,
      );
      await waitFor(() => expect(screen.getByLabelText("Current role")).toHaveTextContent(role));
      expect(Boolean(screen.queryByRole("link", { name: "Assets" }))).toBe(visible);
    },
  );

  it("declares the view_assets guard on the assets route", () => {
    expect(typeof AssetsRoute.options.beforeLoad).toBe("function");
  });
});

describe("Ticket participant name rendering", () => {
  it("replaces user and directory lookups when the store refreshes", async () => {
    state.snapshot = {
      users: [person("old-user", "Old User", "staff")],
      directory: [{ id: "old-directory", name: "Old Directory" }],
      tickets: [],
      assets: [],
      activity: [],
    };
    mount(<RefreshDesk />);
    await waitFor(() => expect(screen.getByLabelText("Loaded user")).toHaveTextContent("Old User"));
    expect(lookup.user("old-user")?.name).toBe("Old User");
    expect(lookup.name("old-directory")).toBe("Old Directory");
    state.snapshot = {
      users: [person("new-user", "New User", "staff")],
      directory: [{ id: "new-directory", name: "New Directory" }],
      tickets: [],
      assets: [],
      activity: [],
    };
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => expect(screen.getByLabelText("Loaded user")).toHaveTextContent("New User"));
    expect(lookup.user("old-user")).toBeUndefined();
    expect(lookup.name("old-directory")).toBeUndefined();
    expect(lookup.user("new-user")?.name).toBe("New User");
    expect(lookup.name("new-directory")).toBe("New Directory");
  });
  it.each(["users", "directory"] as const)(
    "renders and filters names supplied by %s",
    async (source) => {
      const requester = person("requester-1", "Named Requester", "staff");
      const assignee = person("assignee-1", "Named Technician", "technician");
      state.profile = person("caller", "Caller", source === "directory" ? "technician" : "admin");
      state.snapshot = {
        users: source === "users" ? [requester, assignee] : [],
        directory:
          source === "directory" ? [requester, assignee].map(({ id, name }) => ({ id, name })) : [],
        tickets: [
          {
            id: ticket.id,
            school_id: ticket.schoolId,
            subject: ticket.subject,
            description: ticket.description,
            requester_id: ticket.requesterId,
            assignee_id: ticket.assigneeId,
            department_id: "",
            location_id: "",
            category: "",
            priority: ticket.priority,
            status: ticket.status,
            asset_id: null,
            created_at: ticket.createdAt,
            updated_at: ticket.updatedAt,
            due_at: ticket.dueAt,
            resolved_at: null,
          },
        ],
        assets: [],
        activity: [],
      };
      const TicketsPage = Route.options.component;
      if (!TicketsPage) throw new Error("Tickets page is missing");
      mount(<TicketsPage />);
      expect(await screen.findByRole("cell", { name: "Named Requester" })).toBeInTheDocument();
      expect(screen.getByRole("cell", { name: "Named Technician" })).toBeInTheDocument();
      expect(lookup.user(requester.id)?.name ?? lookup.name(requester.id)).toBe("Named Requester");
      fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Named Requester" } });
      expect(screen.getByRole("cell", { name: "Named Requester" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: /Requester/ }));
      expect(screen.getByRole("cell", { name: "Named Requester" })).toBeInTheDocument();
    },
  );
});
