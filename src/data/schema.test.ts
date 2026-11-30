import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const sql = readFileSync(resolve(process.cwd(), "database/reference/001_service_desk.sql"), "utf8");
describe("database reference schema", () => {
  it("defines required durable entities and auth linkage", () => {
    for (const name of [
      "departments",
      "locations",
      "profiles",
      "assets",
      "tickets",
      "ticket_comments",
      "ticket_history",
    ])
      expect(sql).toContain(`public.${name}`);
    expect(sql).toContain("references auth.users(id) on delete cascade");
  });
  it("enables RLS and avoids self-service role assignment", () => {
    for (const name of [
      "departments",
      "locations",
      "profiles",
      "assets",
      "tickets",
      "ticket_comments",
      "ticket_history",
    ])
      expect(sql).toContain(`alter table public.${name} enable row level security`);
    expect(sql).toContain("Only an admin may change a role");
    expect(sql).toContain("requester_id=(select auth.uid())");
  });
  it("contains only synthetic development tenant identifiers in seed", () => {
    const seed = readFileSync(resolve(process.cwd(), "database/reference/seed.sql"), "utf8");
    expect(seed).toContain("Development Lab");
    expect(seed).not.toContain("@prime-school.edu");
  });
});
