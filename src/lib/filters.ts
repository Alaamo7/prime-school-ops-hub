import { isOverdue } from "@/lib/ticket-rules";
import type { Asset, Ticket, TicketPriority, TicketStatus } from "@/types/desk";

/** Sentinel used by the filter dropdowns for "no filter". */
export const ALL_VALUE = "all";

export const PRIORITY_RANK: Record<TicketPriority, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};
export const STATUS_RANK: Record<TicketStatus, number> = {
  open: 0,
  in_progress: 1,
  pending: 2,
  resolved: 3,
  closed: 4,
};

/**
 * Folds text for search: lower-cases it, drops Arabic diacritics and tatweel, and
 * unifies alef, ya and ta-marbuta variants, so «احمد» finds «أحمد» and «طابعه»
 * finds «طابعة». Latin text is only lower-cased.
 */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

export interface TicketFilters {
  query: string;
  /** A ticket status, the pseudo status "overdue", or ALL_VALUE. */
  status: string;
  priority: string;
  category: string;
  department: string;
}

/** Filters tickets. Search matches ticket id, subject or requester name (case-insensitive). */
export function filterTickets(
  tickets: Ticket[],
  f: TicketFilters,
  requesterName: (id: string) => string,
  now: number = Date.now(),
): Ticket[] {
  const q = normalizeSearch(f.query);
  return tickets.filter((tk) => {
    if (
      f.status === "overdue"
        ? !isOverdue(tk, now)
        : f.status !== ALL_VALUE && tk.status !== f.status
    )
      return false;
    if (f.priority !== ALL_VALUE && tk.priority !== f.priority) return false;
    if (f.category !== ALL_VALUE && tk.categoryId !== f.category) return false;
    if (f.department !== ALL_VALUE && tk.departmentId !== f.department) return false;
    if (!q) return true;
    return [tk.id, tk.subject, requesterName(tk.requesterId)].some((v) =>
      normalizeSearch(v).includes(q),
    );
  });
}

/** Compares two sort values: numbers numerically, everything else with locale-aware text order. */
export function compareValues(
  a: string | number,
  b: string | number,
  dir: "asc" | "desc",
  locale: string,
): number {
  const cmp =
    typeof a === "number" && typeof b === "number"
      ? a - b
      : String(a).localeCompare(String(b), locale);
  return dir === "asc" ? cmp : -cmp;
}

export interface AssetFilters {
  query: string;
  category: string;
  status: string;
  department: string;
}

export function filterAssets(assets: Asset[], f: AssetFilters): Asset[] {
  const q = normalizeSearch(f.query);
  return assets.filter((a) => {
    if (f.category !== ALL_VALUE && a.categoryId !== f.category) return false;
    if (f.status !== ALL_VALUE && a.status !== f.status) return false;
    if (f.department !== ALL_VALUE && a.departmentId !== f.department) return false;
    if (!q) return true;
    return [a.tag, a.name, a.serialNumber, a.brand, a.model].some((v) =>
      normalizeSearch(v).includes(q),
    );
  });
}
