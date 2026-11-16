import { SLA_HOURS } from "@/data/mock/reference";
import type { Ticket, TicketPriority, TicketStatus } from "@/types/desk";

const HOUR = 3_600_000;

export const ACTIVE_STATUSES: TicketStatus[] = ["open", "in_progress", "on_hold"];

export function computeDueAt(createdAtIso: string, priority: TicketPriority): string {
  return new Date(new Date(createdAtIso).getTime() + SLA_HOURS[priority].resolution * HOUR).toISOString();
}

/** A ticket is overdue when it is still active and its resolution due date has passed. */
export function isOverdue(ticket: Pick<Ticket, "status" | "dueAt">, now: number = Date.now()): boolean {
  return ACTIVE_STATUSES.includes(ticket.status) && new Date(ticket.dueAt).getTime() < now;
}

/** Resolved on time = resolved/closed with resolvedAt at or before dueAt. */
export function metSla(ticket: Pick<Ticket, "resolvedAt" | "dueAt">): boolean {
  return ticket.resolvedAt !== null && new Date(ticket.resolvedAt).getTime() <= new Date(ticket.dueAt).getTime();
}

export interface TicketSummary {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  overdue: number;
}

export function summarizeTickets(tickets: Ticket[], now: number = Date.now()): TicketSummary {
  return {
    total: tickets.length,
    open: tickets.filter((t) => t.status === "open").length,
    inProgress: tickets.filter((t) => t.status === "in_progress").length,
    resolved: tickets.filter((t) => t.status === "resolved" || t.status === "closed").length,
    overdue: tickets.filter((t) => isOverdue(t, now)).length,
  };
}

export function resolutionHours(ticket: Pick<Ticket, "createdAt" | "resolvedAt">): number | null {
  if (!ticket.resolvedAt) return null;
  return (new Date(ticket.resolvedAt).getTime() - new Date(ticket.createdAt).getTime()) / HOUR;
}
