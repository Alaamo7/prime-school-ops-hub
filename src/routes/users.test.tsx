import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Lang, User } from "@/types/desk";

const state = vi.hoisted(() => ({ users: [] as User[] }));
vi.mock("@/data/desk-store", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/data/desk-store")>();
  return {
    ...actual,
    useDesk: () => ({ users: state.users, tickets: [], loading: false, error: null }),
  };
});

import { I18nProvider } from "@/i18n/I18nProvider";
import { Route } from "./_authenticated.users";

beforeEach(() => {
  localStorage.clear();
  document.cookie = "itsd_lang=; path=/; max-age=0";
});
afterEach(cleanup);

describe("Users page missing department regression", () => {
  it.each([
    { department: null, lang: "en", expected: "Unassigned" },
    { department: "unknown-department", lang: "en", expected: "Unassigned" },
    { department: null, lang: "ar", expected: "غير مُعيّن" },
    { department: "unknown-department", lang: "ar", expected: "غير مُعيّن" },
  ] as const)(
    "renders an unassigned department for $department in $lang without throwing",
    ({ department, lang, expected }) => {
      // Mirrors currentProfile/loadServiceDesk's null-to-empty department mapping.
      state.users = [
        {
          id: "fixture-profile",
          schoolId: "fixture-school",
          name: "Fixture Staff",
          email: "staff@example.invalid",
          role: "staff",
          departmentId: department ?? "",
          jobTitle: { en: "Staff", ar: "موظف" },
          active: true,
        },
      ];
      const UsersPage = Route.options.component;
      if (!UsersPage) throw new Error("Users page component is missing");
      render(
        <I18nProvider initialLang={lang satisfies Lang}>
          <UsersPage />
        </I18nProvider>,
      );
      expect(screen.getByRole("cell", { name: expected })).toBeInTheDocument();
      expect(screen.getByText("Fixture Staff")).toBeInTheDocument();
    },
  );
});
