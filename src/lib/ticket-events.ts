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
    case "status_changed": return { kind: "status" as const, from: event.from_status, to: event.to_status };
    case "assigned": return { kind: "assignee" as const, from: event.from_assignee_name ?? event.from_assignee_id, to: event.to_assignee_name ?? event.to_assignee_id };
    case "priority_changed": return { kind: "priority" as const, from: event.from_priority, to: event.to_priority };
    default: return null;
  }
}

export function isTicketStatus(value: string): value is TicketStatus {
  return ["open", "in_progress", "pending", "resolved", "closed"].includes(value);
}
export function isTicketPriority(value: string): value is TicketPriority {
  return ["low", "medium", "high", "critical"].includes(value);
}

export function newestEvents(events: TicketEvent[]) {
  return [...events].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime() || b.id.localeCompare(a.id));
}