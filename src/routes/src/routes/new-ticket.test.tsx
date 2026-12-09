import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  loading: true,
  assets: [] as { id: string; tag: string; name: string; status: string }[],
}));

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return { ...actual, useNavigate: () => vi.fn() };
});

vi.mock("@/data/desk-store", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/data/desk-store")>();
  return {
    ...actual,
    useDesk: () => ({
      assets: state.assets as ReturnType<typeof actual.useDesk>["assets"],
      users: [],
      tickets: [],
      directory: [],
      activity: [],
      loading: state.loading,
      error: null,
      role: "admin",
      createTicket: vi.fn(),
    }),
  };
});

import { I18nProvider } from "@/i18n/I18nProvider";
import { Route } from "./_authenticated.tickets.new";

beforeEach(() => {
  localStorage.clear();
  document.cookie = "itsd_lang=; path=/; max-age=0";
});
afterEach(cleanup);

function renderPage() {
  const Page = Route.options.component;
  if (!Page) throw new Error("New ticket page component is missing");
  render(
    <I18nProvider initialLang="en">
      <Page />
    </I18nProvider>,
  );
}

describe("Create ticket pickers while the desk snapshot loads", () => {
  it("shows a loading state instead of a half-empty form until the snapshot loads", () => {
    state.loading = true;
    state.assets = [];
    renderPage();
    expect(screen.getByRole("status")).toHaveTextContent(/Loading/);
    expect(screen.queryByRole("combobox", { name: /Related asset/i })).toBeNull();
  });

  it("renders the asset picker with its options once the snapshot has loaded", () => {
    state.loading = false;
    state.assets = [
      { id: "a1", tag: "LAP-0034", name: "Dell Latitude 5440", status: "in_use" },
    ];
    renderPage();
    expect(screen.getByRole("combobox", { name: /Related asset/i })).toBeEnabled();
  });
});
