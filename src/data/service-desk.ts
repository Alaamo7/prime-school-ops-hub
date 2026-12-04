import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { User, Role } from "@/types/desk";
import { computeDueAt } from "@/lib/ticket-rules";
import { getSupabaseForAccessToken } from "./supabase";
import { hasPermission, ROLES } from "@/lib/permissions";
import type { NewTicketInput, NewAssetInput } from "./desk-store";

const tokenSchema = z.string().min(20);
async function authorize(token: string, permission: Parameters<typeof hasPermission>[1]) {
  const supabase = getSupabaseForAccessToken(token);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);
  if (error || !user) throw new Error("Authentication required.");
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id,school_id,active")
    .eq("id", user.id)
    .single();
  const { data: userRole, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .single();
  if (
    profileError ||
    !profile?.active ||
    roleError ||
    !userRole ||
    !hasPermission(userRole.role, permission)
  )
    throw new Error("You do not have permission for this operation.");
  return { supabase, user, profile, role: userRole.role };
}

export type ServiceDeskSnapshot = {
  directory: { id: string; name: string }[];
  tickets: UserTicket[];
  assets: UserAsset[];
  users: User[];
  activity: UserActivity[];
};
export type UserTicket = {
  id: string;
  school_id: string;
  subject: string;
  description: string;
  requester_id: string;
  department_id: string;
  location_id: string;
  category: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "open" | "in_progress" | "pending" | "resolved" | "closed";
  assignee_id: string | null;
  asset_id: string | null;
  created_at: string;
  updated_at: string;
  due_at: string;
  resolved_at: string | null;
};
export type UserAsset = {
  id: string;
  school_id: string;
  tag: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  serial_number: string;
  department_id: string;
  location_id: string;
  assigned_user_id: string | null;
  status: "in_use" | "in_stock" | "in_repair" | "retired";
};
export type UserActivity = {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  event_type: string;
  changes: Record<string, string | number | boolean | null>;
  created_at: string;
};

export const loadServiceDesk = createServerFn({ method: "GET" })
  .validator(z.object({ accessToken: tokenSchema }))
  .handler(async ({ data }): Promise<ServiceDeskSnapshot> => {
    const { supabase, role } = await authorize(data.accessToken, "view_own_tickets");
    const [ticketResult, assetResult, profileResult, historyResult, roleResult] = await Promise.all(
      [
        supabase.from("tickets").select("*").order("created_at", { ascending: false }),
        supabase.from("assets").select("*").order("tag"),
        supabase.from("profiles").select("*").eq("active", true).order("full_name"),
        supabase
          .from("ticket_history")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("user_roles").select("user_id,role"),
      ],
    );
    for (const result of [ticketResult, assetResult, profileResult, historyResult, roleResult])
      if (result.error) throw result.error;
    const rolesByUser = new Map((roleResult.data ?? []).map((r) => [r.user_id, r.role]));
    const users: User[] = hasPermission(role, "view_users")
      ? await Promise.all(
          (profileResult.data ?? []).map(async (p) => {
            let userRole = rolesByUser.get(p.id);
            // IT Managers can read school profiles but only their own role row.
            // The existing school-scoped helper reads other roles without widening RLS.
            if (!userRole) {
              for (const candidate of ROLES) {
                const { data: matches, error } = await supabase.rpc("has_role", {
                  _user_id: p.id,
                  _role: candidate,
                });
                if (error) throw error;
                if (matches) {
                  userRole = candidate;
                  break;
                }
              }
            }
            if (!userRole) throw new Error("Account has no service desk role.");
            return {
              id: p.id,
              schoolId: p.school_id,
              name: p.full_name,
              email: p.email,
              role: userRole,
              departmentId: p.department_id ?? "",
              jobTitle: { en: p.job_title_en, ar: p.job_title_ar },
              active: p.active,
            };
          }),
        )
      : [];
    let directory: ServiceDeskSnapshot["directory"] = [];
    if (!hasPermission(role, "view_users")) {
      const { data: names, error } = await supabase.rpc("ticket_participant_names");
      if (error) throw error;
      directory = (names ?? []).map((row) => ({ id: row.user_id, name: row.full_name }));
    }
    return {
      directory,
      tickets: ticketResult.data ?? [],
      assets: hasPermission(role, "view_assets") ? (assetResult.data ?? []) : [],
      activity: (historyResult.data ?? []).map((item) => ({
        ...item,
        changes:
          item.changes && typeof item.changes === "object" && !Array.isArray(item.changes)
            ? (item.changes as Record<string, string | number | boolean | null>)
            : {},
      })),
      users,
    };
  });

export const createTicketRecord = createServerFn({ method: "POST" })
  .validator(
    z.object({
      accessToken: tokenSchema,
      input: z.object({
        subject: z.string().trim().min(5).max(120),
        description: z.string().trim().min(10).max(2000),
        categoryId: z.string().min(1),
        priority: z.enum(["low", "medium", "high", "critical"]),
        departmentId: z.string().min(1),
        locationId: z.string().min(1),
        assetId: z.string().nullable(),
      }),
    }),
  )
  .handler(async ({ data }) => {
    const { supabase, user, profile } = await authorize(data.accessToken, "create_tickets");
    const input = data.input as Omit<NewTicketInput, "requesterId">;
    const now = new Date().toISOString();
    const { data: row, error } = await supabase
      .from("tickets")
      .insert({
        school_id: profile.school_id,
        subject: input.subject,
        description: input.description,
        requester_id: user.id,
        department_id: input.departmentId,
        location_id: input.locationId,
        category: input.categoryId,
        priority: input.priority,
        status: "open",
        assignee_id: null,
        asset_id: input.assetId,
        resolved_at: null,
        due_at: computeDueAt(now, input.priority),
      })
      .select()
      .single();
    if (error) throw error;
    return row;
  });

export const createAssetRecord = createServerFn({ method: "POST" })
  .validator(
    z.object({
      accessToken: tokenSchema,
      input: z.object({
        tag: z
          .string()
          .trim()
          .min(1)
          .max(30)
          .regex(/^[A-Za-z0-9-]+$/),
        name: z.string().trim().min(1).max(80),
        categoryId: z.string(),
        brand: z.string(),
        model: z.string(),
        serialNumber: z.string(),
        departmentId: z.string(),
        locationId: z.string(),
        assignedUserId: z.string().nullable(),
        status: z.enum(["in_use", "in_stock", "in_repair", "retired"]),
      }),
    }),
  )
  .handler(async ({ data }) => {
    const { supabase, profile } = await authorize(data.accessToken, "manage_assets");
    const input = data.input as NewAssetInput;
    const { data: row, error } = await supabase
      .from("assets")
      .insert({
        school_id: profile.school_id,
        tag: input.tag.toUpperCase(),
        name: input.name,
        category: input.categoryId,
        brand: input.brand,
        model: input.model,
        serial_number: input.serialNumber,
        department_id: input.departmentId,
        location_id: input.locationId,
        assigned_user_id: input.assignedUserId,
        status: input.status,
      })
      .select()
      .single();
    if (error) throw error;
    return row;
  });
