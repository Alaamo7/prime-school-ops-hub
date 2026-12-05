import { monthKey } from "@/lib/dates";
import { isOverdue, metSla, resolutionHours } from "@/lib/ticket-rules";
import type { Ticket, User } from "@/types/desk";

/** Splits a "YYYY-MM" key into [year, month 1-12]. */
export function parseMonthKey(key: string): [number, number] {
  const [y, m] = key.split("-").map(Number);
  return [y ?? 0, m ?? 1];
}

/** Tickets that have a resolution time (resolved or closed). */
const completed = (tickets: Ticket[]) => tickets.filter((t) =>
  (t.status === "resolved" || t.status === "closed") && t.resolvedAt !== null,
);

/** Percentage (0-100) of completed tickets resolved by their due date. 0 when none are completed. */
export function slaCompliancePct(tickets: Ticket[]): number {
  const done = completed(tickets);
  return done.length ? (done.filter(metSla).length / done.length) * 100 : 0;
}

/** Mean hours from creation to resolution over completed tickets. 0 when none are completed. */
export function avgResolutionHours(tickets: Ticket[]): number {
  const done = completed(tickets);
  return done.length ? done.reduce((s, t) => s + (resolutionHours(t) ?? 0), 0) / done.length : 0;
}

/** Percentage (0-100) of all tickets that are completed. 0 when there are no tickets. */
export function resolutionRatePct(tickets: Ticket[]): number {
  return tickets.length ? (completed(tickets).length / tickets.length) * 100 : 0;
}

/** Ticket counts per category id, most frequent first (ties keep category list order). */
export function countByCategory(
  tickets: Ticket[],
  categories: { id: string }[],
): { id: string; count: number }[] {
  return categories
    .map((c) => ({ id: c.id, count: tickets.filter((t) => t.categoryId === c.id).length }))
    .sort((a, b) => b.count - a.count);
}

export interface TechnicianStats {
  user: User;
  active: number;
  overdue: number;
  resolved: number;
  /** Mean resolution hours, or null when the technician has no completed tickets. */
  avg: number | null;
}

export function technicianStats(
  tickets: Ticket[],
  users: User[],
  now: number = Date.now(),
): TechnicianStats[] {
  return users
    .filter((u) => u.role === "technician")
    .map((user) => {
      const mine = tickets.filter((t) => t.assigneeId === user.id);
      const resolved = completed(mine);
      return {
        user,
        active: mine.filter((t) => t.status !== "resolved" && t.status !== "closed").length,
        overdue: mine.filter((t) => isOverdue(t, now)).length,
        resolved: resolved.length,
        avg: resolved.length ? avgResolutionHours(resolved) : null,
      };
    });
}

export interface MonthlyVolume {
  /** "YYYY-MM" in the school's time zone. */
  key: string;
  created: number;
  resolved: number;
}

/**
 * Created/resolved ticket counts for the last `months` calendar months (oldest first, current
 * month last), computed only from the tickets given. Month boundaries use `timeZone`.
 */
export function monthlyVolume(
  tickets: Ticket[],
  now: Date,
  timeZone: string,
  months = 6,
): MonthlyVolume[] {
  const current = monthKey(now, timeZone);
  const [cy, cm] = parseMonthKey(current);
  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(cy, cm - 1 - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return keys.map((key) => ({
    key,
    created: tickets.filter((t) => monthKey(new Date(t.createdAt), timeZone) === key).length,
    resolved: tickets.filter(
      (t) => t.resolvedAt !== null && monthKey(new Date(t.resolvedAt), timeZone) === key,
    ).length,
  }));
}
