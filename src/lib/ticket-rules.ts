import { SLA_HOURS } from "@/data/mock/reference";
import type { Ticket, TicketPriority, TicketStatus } from "@/types/desk";

const HOUR = 3_600_000;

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
