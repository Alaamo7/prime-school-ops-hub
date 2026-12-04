import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "@/types/desk";

const state = vi.hoisted(() => ({ role: "staff" as Role }));
vi.mock("@/data/desk-store", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/data/desk-store")>();
  return {
    ...actual,
    useDesk: () => ({
      assets: [],
      tickets: [],
      users: [],
      directory: [],
      activity: [],
      loading: false,
      error: null,
      role: state.role,
    }),
  };
});

import { I18nProvider } from "@/i18n/I18nProvider";
import { Route } from "./_authenticated.assets";

beforeEach(() => {
  localStorage.clear();
  document.cookie = "itsd_lang=; path=/; max-age=0";
});
afterEach(cleanup);

describe("Assets page Add asset permission", () => {
  it.each([
    { role: "staff", visible: false },
    { role: "technician", visible: true },
    { role: "it_manager", visible: true },
    { role: "admin", visible: true },
  ] as const)(
    "shows the Add asset button for $role only with manage_assets",
    ({ role, visible }) => {
      state.role = role;
      const AssetsPage = Route.options.component;
      if (!AssetsPage) throw new Error("Assets page component is missing");
      render(
        <I18nProvider initialLang="en">
          <AssetsPage />
        </I18nProvider>,
      );
      expect(Boolean(screen.queryByRole("button", { name: "Add asset" }))).toBe(visible);
    },
  );
});
