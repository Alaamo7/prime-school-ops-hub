import { AlertTriangle } from "lucide-react";

import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import type { AssetStatus, Role, TicketPriority, TicketStatus } from "@/types/desk";

const base =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset";

const STATUS_TONE: Record<TicketStatus | "overdue", string> = {
  open: "bg-status-open/10 text-status-open ring-status-open/25",
  in_progress: "bg-status-progress/10 text-status-progress ring-status-progress/25",
  pending: "bg-status-hold/10 text-status-hold ring-status-hold/25",
  resolved: "bg-status-resolved/10 text-status-resolved ring-status-resolved/25",
  closed: "bg-status-closed/10 text-status-closed ring-status-closed/25",
  overdue: "bg-status-overdue/10 text-status-overdue ring-status-overdue/30",
};

const DOT: Record<TicketStatus, string> = {
  open: "bg-status-open",
  in_progress: "bg-status-progress",
  pending: "bg-status-hold",
  resolved: "bg-status-resolved",
  closed: "bg-status-closed",
};

export function StatusBadge({ status, className }: { status: TicketStatus; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn(base, STATUS_TONE[status], className)}>
      <span className={cn("size-1.5 rounded-full", DOT[status])} aria-hidden />
      {t.status[status]}
    </span>
  );
}

export function OverdueBadge() {
  const { t } = useI18n();
  return (
    <span className={cn(base, STATUS_TONE.overdue)}>
      <AlertTriangle className="size-3" aria-hidden />
      {t.status.overdue}
    </span>
  );
}

const PRIORITY_TONE: Record<TicketPriority, string> = {
  low: "text-priority-low",
  medium: "text-priority-medium",
  high: "text-priority-high",
  critical: "text-priority-critical",
};
const PRIORITY_BARS: Record<TicketPriority, number> = { low: 1, medium: 2, high: 3, critical: 4 };

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const { t } = useI18n();
  const level = PRIORITY_BARS[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium",
        PRIORITY_TONE[priority],
      )}
    >
      <span className="flex h-3 items-end gap-px" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn("w-[3px] rounded-sm", i <= level ? "bg-current" : "bg-border")}
            style={{ height: `${25 * i}%` }}
          />
        ))}
      </span>
      {t.priority[priority]}
    </span>
  );
}

const ASSET_TONE: Record<AssetStatus, string> = {
  in_use: STATUS_TONE.resolved,
  in_stock: STATUS_TONE.open,
  in_repair: STATUS_TONE.in_progress,
  retired: STATUS_TONE.closed,
};

export function AssetStatusBadge({ status }: { status: AssetStatus }) {
  const { t } = useI18n();
  return <span className={cn(base, ASSET_TONE[status])}>{t.assetStatus[status]}</span>;
}

const ROLE_TONE: Record<Role, string> = {
  admin: "bg-primary/10 text-primary ring-primary/25",
  it_manager: STATUS_TONE.in_progress,
  technician: STATUS_TONE.open,
  staff: STATUS_TONE.closed,
};

export function RoleBadge({ role }: { role: Role }) {
  const { t } = useI18n();
  return <span className={cn(base, ROLE_TONE[role])}>{t.role[role]}</span>;
}
