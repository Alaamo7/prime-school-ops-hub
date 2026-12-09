// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const original = readFileSync(
  resolve(
    process.cwd(),
    "supabase/migrations/20261130123750_fc5123f2-4104-4477-bfbd-0e8731ba10d7.sql",
  ),
  "utf8",
);
const repair = readFileSync(
  resolve(
    process.cwd(),
    "supabase/migrations/20261201064704_55b23a89-4085-463d-9dcd-de260eefa859.sql",
  ),
  "utf8",
);
const schoolA = "00000000-0000-4000-8000-000000000001";
const schoolB = "00000000-0000-4000-8000-000000000002";
const subjectA = "00000000-0000-4000-8000-000000000011";
const subjectB = "00000000-0000-4000-8000-000000000012";
let db: PGlite;

// Execute the actual PL/pgSQL on metadata-event fixtures in an isolated database.
// No auth.users table, real users, network connection, or seed data is involved.
async function insertEvent(app: unknown = {}, user: unknown = {}, id = subjectA) {
  await db.query(
    "INSERT INTO test.lifecycle_events(id,raw_app_meta_data,raw_user_meta_data,email) VALUES($1,$2,$3,'fixture@example.invalid')",
    [id, JSON.stringify(app), JSON.stringify(user)],
  );
}
async function updateEvent(app: unknown, id = subjectA) {
  await db.query("UPDATE test.lifecycle_events SET raw_app_meta_data=$1 WHERE id=$2", [
    JSON.stringify(app),
    id,
  ]);
}
async function state() {
  const profiles = await db.query(
    "SELECT id,school_id,full_name,email FROM public.profiles ORDER BY id",
  );
  const roles = await db.query("SELECT user_id,role FROM public.user_roles ORDER BY user_id");
  return { profiles: profiles.rows, roles: roles.rows };
}

describe("fail-closed Auth lifecycle migration (isolated PostgreSQL)", () => {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE SCHEMA test; CREATE SCHEMA auth;
      CREATE TYPE public.app_role AS ENUM ('admin','it_manager','technician','staff');
      CREATE TABLE test.lifecycle_events(id uuid PRIMARY KEY, raw_app_meta_data jsonb, raw_user_meta_data jsonb, email text);
      CREATE TABLE public.profiles(id uuid PRIMARY KEY, school_id uuid NOT NULL, full_name text NOT NULL, email text NOT NULL, active boolean NOT NULL DEFAULT true);
      CREATE TABLE public.user_roles(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE, role public.app_role NOT NULL DEFAULT 'staff');
      CREATE FUNCTION public.rls_auto_enable() RETURNS event_trigger LANGUAGE plpgsql AS $$ BEGIN RETURN; END; $$;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.subject',true),'')::uuid $$;
    `);
    for (const name of ["current_school_id", "current_role"]) {
      const definition = original.match(
        new RegExp(`CREATE OR REPLACE FUNCTION public\\.${name}\\(\\)[\\s\\S]*?\\$\\$;`),
      )?.[0];
      if (!definition) throw new Error(`Missing migration function: ${name}`);
      await db.exec(definition);
    }
    await db.exec(repair.replaceAll("ON auth.users", "ON test.lifecycle_events"));
    await db.exec(`
      CREATE TRIGGER fixture_insert AFTER INSERT ON test.lifecycle_events FOR EACH ROW EXECUTE FUNCTION public.bootstrap_requester_profile();
      CREATE TABLE test.school_records(school_id uuid NOT NULL);
      INSERT INTO test.school_records VALUES ('${schoolA}'),('${schoolB}');
      GRANT USAGE ON SCHEMA test,auth TO authenticated;
      GRANT SELECT ON test.school_records TO authenticated;
      ALTER TABLE test.school_records ENABLE ROW LEVEL SECURITY;
      CREATE POLICY school_scope ON test.school_records FOR SELECT TO authenticated USING (school_id=(SELECT public.current_school_id()));
    `);
  }, 30000);
  beforeEach(async () => {
    await db.exec(
      "RESET ROLE; TRUNCATE test.lifecycle_events,public.profiles,public.user_roles; SELECT set_config('test.subject','',false);",
    );
  });
  afterAll(async () => {
    await db?.close();
  });

  it("INSERT without school succeeds but grants no profile, role or school access", async () => {
    await insertEvent();
    expect(await state()).toEqual({ profiles: [], roles: [] });
    await db.query("SELECT set_config('test.subject',$1,false)", [subjectA]);
    await db.exec("SET ROLE authenticated");
    expect((await db.query("SELECT * FROM test.school_records")).rows).toEqual([]);
  });

  it("INSERT with school provisions that school and only staff", async () => {
    await insertEvent({ school_id: schoolA });
    expect(await state()).toEqual({
      profiles: [
        {
          id: subjectA,
          school_id: schoolA,
          full_name: "New requester",
          email: "fixture@example.invalid",
        },
      ],
      roles: [{ user_id: subjectA, role: "staff" }],
    });
  });

  it("UPDATE adding school provisions after an initially unassigned INSERT", async () => {
    await insertEvent();
    await updateEvent({ school_id: schoolA });
    expect((await state()).profiles).toEqual([
      expect.objectContaining({ id: subjectA, school_id: schoolA }),
    ]);
    expect((await state()).roles).toEqual([{ user_id: subjectA, role: "staff" }]);
  });

  it("repeated metadata updates never duplicate or overwrite profiles or roles", async () => {
    await insertEvent({ school_id: schoolA }, { full_name: "Original" });
    await db.exec(
      "UPDATE public.user_roles SET role='it_manager'; UPDATE test.lifecycle_events SET raw_user_meta_data='{}',email='changed@example.invalid';",
    );
    const before = await state();
    await updateEvent({ school_id: schoolA, extra: 1 });
    await updateEvent({ school_id: schoolA, extra: 2 });
    expect(await state()).toEqual(before);
  });

  it("blocks school changes and rolls back metadata without moving the profile", async () => {
    await insertEvent({ school_id: schoolA });
    const before = await state();
    await expect(updateEvent({ school_id: schoolB })).rejects.toThrow(
      "School assignment cannot be changed or removed after provisioning",
    );
    expect(await state()).toEqual(before);
    expect((await db.query("SELECT raw_app_meta_data FROM test.lifecycle_events")).rows).toEqual([
      { raw_app_meta_data: { school_id: schoolA } },
    ]);
  });

  it.each([{}, { school_id: "" }, null])(
    "blocks school removal %j after provisioning",
    async (metadata) => {
      await insertEvent({ school_id: schoolA });
      const before = await state();
      await expect(updateEvent(metadata)).rejects.toThrow(
        "School assignment cannot be changed or removed after provisioning",
      );
      expect(await state()).toEqual(before);
    },
  );

  it("keeps provisioned schools isolated by the existing school helper", async () => {
    await insertEvent({ school_id: schoolA });
    await insertEvent({ school_id: schoolB }, {}, subjectB);
    await db.query("SELECT set_config('test.subject',$1,false)", [subjectA]);
    await db.exec("SET ROLE authenticated");
    expect((await db.query("SELECT * FROM test.school_records")).rows).toEqual([
      { school_id: schoolA },
    ]);
    await db.query("SELECT set_config('test.subject',$1,false)", [subjectB]);
    expect((await db.query("SELECT * FROM test.school_records")).rows).toEqual([
      { school_id: schoolB },
    ]);
  });

  it("never trusts user metadata for school assignment", async () => {
    await insertEvent({}, { school_id: schoolB, role: "admin" });
    expect(await state()).toEqual({ profiles: [], roles: [] });
    await updateEvent({ school_id: schoolA });
    expect((await state()).profiles).toEqual([expect.objectContaining({ school_id: schoolA })]);
    expect((await state()).roles).toEqual([{ user_id: subjectA, role: "staff" }]);
  });

  it.each(["admin", "it_manager", "technician"])(
    "ignores requested %s privileges in either metadata source",
    async (role) => {
      await insertEvent({ school_id: schoolA, role }, { role });
      await updateEvent({ school_id: schoolA, role });
      expect((await state()).roles).toEqual([{ user_id: subjectA, role: "staff" }]);
    },
  );

  it("preserves a pre-existing role rather than resetting it during provisioning", async () => {
    await insertEvent();
    await db.query("INSERT INTO public.user_roles(user_id,role) VALUES($1,'technician')", [
      subjectA,
    ]);
    await updateEvent({ school_id: schoolA });
    expect((await state()).roles).toEqual([{ user_id: subjectA, role: "technician" }]);
  });

  it("rejects malformed school IDs without partially provisioning", async () => {
    await insertEvent();
    await expect(updateEvent({ school_id: "invalid" })).rejects.toThrow(
      "invalid input syntax for type uuid",
    );
    expect(await state()).toEqual({ profiles: [], roles: [] });
  });

  it("uses SECURITY DEFINER with empty search_path and denies API-role execution", async () => {
    const config = await db.query(
      "SELECT prosecdef,proconfig FROM pg_proc WHERE oid='public.bootstrap_requester_profile()'::regprocedure",
    );
    expect(config.rows).toEqual([{ prosecdef: true, proconfig: ['search_path=""'] }]);
    for (const role of ["anon", "authenticated"]) {
      for (const fn of ["bootstrap_requester_profile", "rls_auto_enable"]) {
        expect(
          (
            await db.query("SELECT has_function_privilege($1,$2,'EXECUTE') AS allowed", [
              role,
              `public.${fn}()`,
            ])
          ).rows,
        ).toEqual([{ allowed: false }]);
      }
    }
  });
});
