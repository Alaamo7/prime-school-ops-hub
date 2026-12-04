import { Cell, Pie, PieChart } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import type { Ticket, TicketPriority, TicketStatus } from "@/types/desk";

const STATUS_ORDER: TicketStatus[] = ["open", "in_progress", "pending", "resolved", "closed"];
const STATUS_COLOR: Record<TicketStatus, string> = {
  open: "var(--status-open)",
  in_progress: "var(--status-progress)",
  pending: "var(--status-hold)",
  resolved: "var(--status-resolved)",
  closed: "var(--status-closed)",
};
const STATUS_SWATCH: Record<TicketStatus, string> = {
  open: "bg-status-open",
  in_progress: "bg-status-progress",
  pending: "bg-status-hold",
  resolved: "bg-status-resolved",
  closed: "bg-status-closed",
};

export function StatusDonut({ tickets }: { tickets: Ticket[] }) {
  const { t, fmtNumber } = useI18n();
  const data = STATUS_ORDER.map((s) => ({
    key: s,
    name: t.status[s],
    value: tickets.filter((tk) => tk.status === s).length,
    fill: STATUS_COLOR[s],
  }));
  const config = Object.fromEntries(
    STATUS_ORDER.map((s) => [s, { label: t.status[s], color: STATUS_COLOR[s] }]),
  ) as ChartConfig;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative w-44 shrink-0">
        <ChartContainer config={config} className="aspect-square w-44">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
            <Pie
              isAnimationActive={false}
              data={data}
              dataKey="value"
              nameKey="key"
              innerRadius={52}
              outerRadius={80}
              strokeWidth={2}
              stroke="var(--card)"
            >
              {data.map((d) => (
                <Cell key={d.key} fill={d.fill} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="tabular text-2xl font-semibold">{fmtNumber(tickets.length)}</p>
            <p className="text-xs text-muted-foreground">{t.dashboard.total}</p>
          </div>
        </div>
      </div>
      <ul className="w-full space-y-2">
        {data.map((d) => (
          <li key={d.key} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <span className={cn("size-2.5 rounded-sm", STATUS_SWATCH[d.key])} aria-hidden />
              {d.name}
            </span>
            <span className="tabular font-medium">{fmtNumber(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const PRIORITY_ORDER: TicketPriority[] = ["critical", "high", "medium", "low"];
const PRIORITY_BAR: Record<TicketPriority, string> = {
  critical: "bg-priority-critical",
  high: "bg-priority-high",
  medium: "bg-priority-medium",
  low: "bg-priority-low",
};

export function PriorityBars({ tickets }: { tickets: Ticket[] }) {
  const { t, fmtNumber } = useI18n();
  const max = Math.max(
    1,
    ...PRIORITY_ORDER.map((p) => tickets.filter((tk) => tk.priority === p).length),
  );
  return (
    <ul className="space-y-4">
      {PRIORITY_ORDER.map((p) => {
        const count = tickets.filter((tk) => tk.priority === p).length;
        const pct = tickets.length ? Math.round((count / tickets.length) * 100) : 0;
        return (
          <li key={p}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium">{t.priority[p]}</span>
              <span className="tabular text-muted-foreground">
                {fmtNumber(count)} · {fmtNumber(pct)}%
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="presentation">
              <div
                className={cn("h-full rounded-full", PRIORITY_BAR[p])}
                style={{ width: `${(count / max) * 100}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
