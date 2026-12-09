import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { User, Role } from "@/types/desk";
import { computeDueAt, canViewTicket, canAssignTicket, transitionPatch } from "@/lib/ticket-rules";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { getSupabaseForAccessToken } from "./supabase";
import { hasPermission, ROLES } from "@/lib/permissions";
import { EVENT_PAGE_SIZE, type TicketEvent, type TicketEventPage } from "@/lib/ticket-events";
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
    const { data: row, error } = await supabase.rpc("save_ticket_with_events", {
      p_ticket_id: null,
      p_values: {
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
      },
    });
    if (error) throw error;
    if (!row) throw new Error("Could not save the ticket and its history.");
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

export type TicketPerson = { id: string; name: string; email: string | null };
export type TicketDetailRecord = {
  events: TicketEvent[];
  hasMoreEvents: boolean;
  ticket: UserTicket;
  requester: TicketPerson | null;
  assignee: TicketPerson | null;
  asset: UserAsset | null;
  technicians: TicketPerson[];
  callerId: string;
  role: Role;
};

async function ticketAccess(supabase: SupabaseClient<Database>, userId: string, ticketId: string) {
  const [profileResult, roleResult, ticketResult] = await Promise.all([
    supabase.from("profiles").select("id,school_id,active").eq("id", userId).single(),
    supabase.from("user_roles").select("role").eq("user_id", userId).single(),
    supabase.from("tickets").select("*").eq("id", ticketId).single(),
  ]);
  const profile = profileResult.data;
  const role = roleResult.data?.role;
  const ticket = ticketResult.data;
  if (
    profileResult.error ||
    roleResult.error ||
    ticketResult.error ||
    !profile?.active ||
    !role ||
    !ticket ||
    profile.school_id !== ticket.school_id ||
    !canViewTicket(role, userId, {
      requesterId: ticket.requester_id,
      assigneeId: ticket.assignee_id,
    })
  )
    throw new Error("Ticket not found or access denied.");
  return { ticket: ticket as UserTicket, role, schoolId: profile.school_id };
}

async function readEvents(
  supabase: SupabaseClient<Database>,
  ticketId: string,
  offset: number,
): Promise<TicketEventPage> {
  const { data, error } = await supabase.rpc("read_ticket_events", {
    p_ticket_id: ticketId,
    p_offset: offset,
  });
  if (error) throw new Error("Could not load ticket history.");
  return {
    events: (data ?? []).slice(0, EVENT_PAGE_SIZE) as TicketEvent[],
    hasMore: (data?.length ?? 0) > EVENT_PAGE_SIZE,
    nextOffset: offset + Math.min(data?.length ?? 0, EVENT_PAGE_SIZE),
  };
}

export const loadTicketRecord = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ ticketId: z.string().min(1) }))
  .handler(async ({ data, context }): Promise<TicketDetailRecord> => {
    const { supabase, userId } = context;
    const { ticket, role, schoolId } = await ticketAccess(supabase, userId, data.ticketId);
    const ids = [ticket.requester_id, ...(ticket.assignee_id ? [ticket.assignee_id] : [])];
    const [peopleResult, namesResult, assetResult, history] = await Promise.all([
      supabase
        .from("profiles")
        .select("id,full_name,email")
        .eq("school_id", schoolId)
        .in("id", ids),
      supabase.rpc("ticket_participant_names"),
      ticket.asset_id
        ? supabase
            .from("assets")
            .select("*")
            .eq("id", ticket.asset_id)
            .eq("school_id", schoolId)
            .single()
        : Promise.resolve({ data: null, error: null }),
      readEvents(supabase, ticket.id, 0),
    ]);
    if (peopleResult.error || namesResult.error || assetResult.error)
      throw new Error("Could not load ticket references.");
    // The existing profile policies hide other people's emails from restricted roles.
    // Keep that boundary: use the name-only RPC without inventing an email or bypassing RLS.
    const person = (id: string | null): TicketPerson | null => {
      if (!id) return null;
      const profile = peopleResult.data?.find((p) => p.id === id);
      const name = profile?.full_name ?? namesResult.data?.find((p) => p.user_id === id)?.full_name;
      return name ? { id, name, email: profile?.email ?? null } : null;
    };
    const technicians: TicketPerson[] = [];
    if (canAssignTicket(role)) {
      const [profiles, roles] = await Promise.all([
        supabase
          .from("profiles")
          .select("id,full_name,email")
          .eq("school_id", schoolId)
          .eq("active", true)
          .order("full_name"),
        supabase.from("user_roles").select("user_id,role").eq("role", "technician"),
      ]);
      if (profiles.error || roles.error) throw new Error("Could not load technicians.");
      const technicianIds = new Set((roles.data ?? []).map((r) => r.user_id));
      for (const profile of profiles.data ?? []) {
        let technician = technicianIds.has(profile.id);
        // IT Managers cannot SELECT other role rows; the existing school-scoped helper can check them.
        if (!technician && role === "it_manager") {
          const result = await supabase.rpc("has_role", {
            _user_id: profile.id,
            _role: "technician",
          });
          if (result.error) throw new Error("Could not verify technician role.");
          technician = result.data;
        }
        if (technician)
          technicians.push({ id: profile.id, name: profile.full_name, email: profile.email });
      }
    }
    return {
      events: history.events,
      hasMoreEvents: history.hasMore,
      ticket,
      requester: person(ticket.requester_id),
      assignee: person(ticket.assignee_id),
      asset: assetResult.data as UserAsset | null,
      technicians,
      callerId: userId,
      role,
    };
  });

export const loadTicketEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ ticketId: z.string().min(1), offset: z.number().int().min(0) }))
  .handler(async ({ data, context }): Promise<TicketEventPage> => {
    await ticketAccess(context.supabase, context.userId, data.ticketId);
    return readEvents(context.supabase, data.ticketId, data.offset);
  });

export const updateTicketRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      ticketId: z.string().min(1),
      expectedUpdatedAt: z.string().datetime({ offset: true }),
      action: z.discriminatedUnion("type", [
        z.object({ type: z.literal("assign"), technicianId: z.string().uuid() }),
        z.object({
          type: z.literal("status"),
          status: z.enum(["in_progress", "pending", "resolved", "closed"]),
        }),
        z.object({
          type: z.literal("priority"),
          priority: z.enum(["low", "medium", "high", "critical"]),
        }),
      ]),
    }),
  )
  .handler(async ({ data, context }): Promise<UserTicket> => {
    const { supabase, userId } = context;
    const { ticket, role, schoolId } = await ticketAccess(supabase, userId, data.ticketId);
    const now = new Date().toISOString();
    let patch: {
      status: UserTicket["status"];
      assignee_id?: string;
      priority?: UserTicket["priority"];
      resolved_at?: string | null;
      updated_at: string;
    };
    if (data.action.type === "assign") {
      if (!canAssignTicket(role)) throw new Error("You cannot assign tickets.");
      const [profile, technicianRole] = await Promise.all([
        supabase
          .from("profiles")
          .select("id")
          .eq("id", data.action.technicianId)
          .eq("school_id", schoolId)
          .eq("active", true)
          .single(),
        supabase.rpc("has_role", { _user_id: data.action.technicianId, _role: "technician" }),
      ]);
      if (profile.error || !profile.data || technicianRole.error || !technicianRole.data)
        throw new Error("Choose an active technician in this school.");
      patch = {
        assignee_id: data.action.technicianId,
        status: ticket.status === "open" ? "in_progress" : ticket.status,
        updated_at: now,
      };
    } else if (data.action.type === "priority") {
      if (
        !hasPermission(role, "resolve_tickets") ||
        (role === "technician" && (ticket.assignee_id !== userId || ticket.status === "closed"))
      )
        throw new Error("You cannot change this ticket's priority.");
      patch = { status: ticket.status, priority: data.action.priority, updated_at: now };
    } else {
      patch = transitionPatch(
        role,
        userId,
        { status: ticket.status, assigneeId: ticket.assignee_id, resolvedAt: ticket.resolved_at },
        data.action.status,
        now,
      );
    }
    // Compare both version and assignment: a stale tab must not overwrite a reassignment/status change.
    const result = await supabase.rpc("save_ticket_with_events", {
      p_ticket_id: ticket.id,
      p_values: patch,
      p_expected_updated_at: data.expectedUpdatedAt,
      p_expected_status: ticket.status,
      ...(ticket.assignee_id ? { p_expected_assignee_id: ticket.assignee_id } : {}),
    });
    if (result.error)
      throw new Error(
        result.error.message.includes("Ticket changed")
          ? "Ticket changed. Reload it before trying again."
          : "Could not save the ticket and its history.",
      );
    if (!result.data) throw new Error("Ticket changed. Reload it before trying again.");
    return result.data as UserTicket;
  });
