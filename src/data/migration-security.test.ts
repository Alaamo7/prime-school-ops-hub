import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  resolve(
    process.cwd(),
    "supabase/migrations/20261130123750_fc5123f2-4104-4477-bfbd-0e8731ba10d7.sql",
  ),
  "utf8",
);
const tables = [
  "departments",
  "locations",
  "profiles",
  "user_roles",
  "assets",
  "tickets",
  "ticket_comments",
  "ticket_history",
];

describe("applied service desk migration", () => {
  it("keeps exactly Admin, IT Manager, Technician and Staff in a separate role table", () => {
    const roles = sql.match(/CREATE TYPE public\.app_role AS ENUM\s*\(([^)]+)\)/i)?.[1];
    expect(roles?.match(/'([^']+)'/g)).toEqual([
      "'admin'",
      "'it_manager'",
      "'technician'",
      "'staff'",
    ]);
    const profile = sql.match(/CREATE TABLE public\.profiles\s*\(([\s\S]*?)\n\);/i)?.[1];
    expect(profile).toBeDefined();
    expect(profile).not.toMatch(/\brole\b/i);
    expect(sql).toMatch(
      /user_id uuid NOT NULL UNIQUE REFERENCES auth\.users\(id\) ON DELETE CASCADE/i,
    );
  });

  it.each(tables)("enables RLS and grants policy-needed API access on %s", (table) => {
    const create = sql.indexOf(`CREATE TABLE public.${table} (`);
    const grant = sql.indexOf(`GRANT SELECT`, create);
    const rls = sql.indexOf(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`, create);
    const policy = sql.indexOf(`CREATE POLICY ${table}_`, create);
    expect(create).toBeGreaterThanOrEqual(0);
    expect(grant).toBeGreaterThan(create);
    expect(rls).toBeGreaterThan(grant);
    expect(policy).toBeGreaterThan(rls);
    expect(sql.slice(grant, rls)).toContain(`ON public.${table} TO authenticated`);
    expect(sql.slice(grant, rls)).toContain(`GRANT ALL ON public.${table} TO service_role`);
    expect(sql).not.toMatch(/GRANT[^;]*TO anon/i);
  });

  it("does not grant Staff access to internal comments", () => {
    const insertPolicy = sql.match(/CREATE POLICY ticket_comments_insert[^;]+;/i)?.[0];
    expect(insertPolicy).toContain(
      "NOT internal OR (SELECT public.current_role()) IN ('admin','it_manager','technician')",
    );
    expect(insertPolicy).toContain("author_id=(SELECT auth.uid())");
  });

  it("restricts ticket assignment changes to Admin and IT Manager", () => {
    expect(sql).toContain(
      "public.current_role()='technician' AND (NEW.assignee_id IS DISTINCT FROM OLD.assignee_id",
    );
    expect(sql).toContain("Only Admin or IT Manager may change assignment, priority or due date");
    expect(sql).toContain("CREATE TRIGGER tickets_validate BEFORE INSERT OR UPDATE");
  });

  it("adds no seed data and does not trust user metadata for roles or schools", () => {
    expect(sql).not.toMatch(
      /INSERT INTO public\.(departments|locations|assets|tickets|ticket_comments|ticket_history)\b/i,
    );
    expect(sql).toContain("NEW.raw_app_meta_data ->> 'school_id'");
    expect(sql).toContain("INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'staff')");
    expect(sql).not.toMatch(/raw_user_meta_data\s*->>\s*'(role|school_id)'/i);
  });
});
