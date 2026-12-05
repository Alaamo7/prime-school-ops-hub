import { SLA_HOURS } from "@/data/mock/reference";
import type { Ticket, TicketPriority, TicketStatus } from "@/types/desk";
import type { Role } from "@/types/desk";
import { hasPermission } from "./permissions";

const HOUR = 3_600_000;

export const NEXT_STATUSES: Record<TicketStatus, readonly TicketStatus[]> = {
  open: ["in_progress"],
  in_progress: ["pending", "resolved"],
  pending: ["in_progress", "resolved"],
  resolved: ["closed", "in_progress"],
  closed: ["in_progress"],
};

export function canViewTicket(role: Role, userId: string, ticket: Pick<Ticket, "requesterId" | "assigneeId">) {
  return hasPermission(role, "view_all_tickets") || ticket.requesterId === userId ||
    (role === "technician" && ticket.assigneeId === userId);
}

export function canAssignTicket(role: Role) {
  return hasPermission(role, "assign_tickets");
}

export function validNextStatuses(role: Role, userId: string, ticket: Pick<Ticket, "status" | "assigneeId">): readonly TicketStatus[] {
  if (!hasPermission(role, "resolve_tickets")) return [];
  if (role === "technician" && (ticket.assigneeId !== userId || ticket.status === "closed")) return [];
  return NEXT_STATUSES[ticket.status];
}

export function transitionPatch(role: Role, userId: string, ticket: Pick<Ticket, "status" | "assigneeId" | "resolvedAt">, next: TicketStatus, now: string) {
  if (!validNextStatuses(role, userId, ticket).includes(next)) throw new Error("Invalid or forbidden ticket transition.");
  if (ticket.status === "open" && !ticket.assigneeId) throw new Error("Assign a technician before starting this ticket.");
  return {
    status: next,
    resolved_at: next === "resolved" ? now : next === "in_progress" ? null : ticket.resolvedAt,
    updated_at: now,
  };
}

export function ticketTimeline(ticket: Pick<Ticket, "createdAt" | "updatedAt" | "resolvedAt">) {
  return [
    { kind: "created" as const, at: ticket.createdAt },
    { kind: "updated" as const, at: ticket.updatedAt },
    ...(ticket.resolvedAt ? [{ kind: "resolved" as const, at: ticket.resolvedAt }] : []),
  ].sort((a, b) => b.at.localeCompare(a.at));
}

export const ACTIVE_STATUSES: TicketStatus[] = ["open", "in_progress", "pending"];

export function computeDueAt(createdAtIso: string, priority: TicketPriority): string {
  return new Date(
    new Date(createdAtIso).getTime() + SLA_HOURS[priority].resolution * HOUR,
  ).toISOString();
}

/** A ticket is overdue when it is still active and its resolution due date has passed. */
export function isOverdue(
  ticket: Pick<Ticket, "status" | "dueAt">,
  now: number = Date.now(),
): boolean {
  return ACTIVE_STATUSES.includes(ticket.status) && new Date(ticket.dueAt).getTime() < now;
}

/** Resolved on time = resolved/closed with resolvedAt at or before dueAt. */
export function metSla(ticket: Pick<Ticket, "resolvedAt" | "dueAt">): boolean {
  return (
    ticket.resolvedAt !== null &&
    new Date(ticket.resolvedAt).getTime() <= new Date(ticket.dueAt).getTime()
  );
}

export interface TicketSummary {
  total: number;
  open: number;
  inProgress: number;
  pending: number;
  resolved: number;
  closed: number;
  overdue: number;
}

/** Resolved and closed are counted separately; `pending` is the "waiting" status. */
export function summarizeTickets(tickets: Ticket[], now: number = Date.now()): TicketSummary {
  const count = (status: TicketStatus) => tickets.filter((t) => t.status === status).length;
  return {
    total: tickets.length,
    open: count("open"),
    inProgress: count("in_progress"),
    pending: count("pending"),
    resolved: count("resolved"),
    closed: count("closed"),
    overdue: tickets.filter((t) => isOverdue(t, now)).length,
  };
}

export function resolutionHours(ticket: Pick<Ticket, "createdAt" | "resolvedAt">): number | null {
  if (!ticket.resolvedAt) return null;
  return (new Date(ticket.resolvedAt).getTime() - new Date(ticket.createdAt).getTime()) / HOUR;
}
