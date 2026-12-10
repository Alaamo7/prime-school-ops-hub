import type { Database } from "@/integrations/supabase/types";
import type { TicketPriority, TicketStatus } from "@/types/desk";

export type TicketEvent = Database["public"]["Tables"]["ticket_events"]["Row"] & {
  actor_name: string | null;
  from_assignee_name: string | null;
  to_assignee_name: string | null;
};
export type TicketEventPage = { events: TicketEvent[]; hasMore: boolean; nextOffset: number };
export const EVENT_PAGE_SIZE = 50;

export function eventChange(event: TicketEvent) {
  switch (event.action) {
    case "status_changed":
      return { kind: "status" as const, from: event.from_status, to: event.to_status };
    case "assigned":
      return {
        kind: "assignee" as const,
        from: event.from_assignee_name ?? event.from_assignee_id,
        to: event.to_assignee_name ?? event.to_assignee_id,
      };
    case "priority_changed":
      return { kind: "priority" as const, from: event.from_priority, to: event.to_priority };
    default:
      return null;
  }
}

export function isTicketStatus(value: string): value is TicketStatus {
  return ["open", "in_progress", "pending", "resolved", "closed"].includes(value);
}
export function isTicketPriority(value: string): value is TicketPriority {
  return ["low", "medium", "high", "critical"].includes(value);
}

export function newestEvents(events: TicketEvent[]) {
  return [...events].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime() ||
      b.id.localeCompare(a.id),
  );
}

/** The columns the dashboard activity feed reads from `ticket_events`. */
export type ActivitySourceEvent = {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  action: string;
  to_status: string | null;
  created_at: string;
};

export type ActivityRow = {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  event_type: string;
  changes: Record<string, string | number | boolean | null>;
  created_at: string;
};

/**
 * The dashboard feed reads `ticket_events`, the table the ticket workflow writes to.
 * `ticket_history` is the older table and no longer receives rows, so reading it left the
 * "Recent activity" panel permanently empty.
 */
export const ACTIVITY_ACTIONS = ["created", "assigned", "status_changed"] as const;

export function activityFromEvents(events: ActivitySourceEvent[]): ActivityRow[] {
  return events
    .filter((event) => (ACTIVITY_ACTIONS as readonly string[]).includes(event.action))
    .map((event) => ({
      id: event.id,
      ticket_id: event.ticket_id,
      actor_id: event.actor_id,
      event_type: event.action,
      changes:
        event.action === "status_changed" && event.to_status ? { status: event.to_status } : {},
      created_at: event.created_at,
    }));
}
