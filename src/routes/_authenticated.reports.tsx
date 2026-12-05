import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Gauge, Timer } from "lucide-react";
import { summarizeTickets } from "@/lib/ticket-rules";
import { StatusDonut } from "@/components/desk/TicketDistributions";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { PageHeader } from "@/components/desk/PageHeader";
import { Panel } from "@/components/desk/Panel";
import { StatCard } from "@/components/desk/StatCard";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SCHOOL, TICKET_CATEGORIES, useDesk } from "@/data/desk-store";
import { requirePermission } from "@/lib/require-permission";
import { useI18n } from "@/i18n/I18nProvider";
import {
  avgResolutionHours,
  countByCategory,
  monthlyVolume,
  parseMonthKey,
  resolutionRatePct,
  slaCompliancePct,
  technicianStats,
} from "@/lib/report-stats";

export const Route = createFileRoute("/_authenticated/reports")({
  beforeLoad: () => requirePermission("view_reports"),
  head: () => ({
    meta: [
      { title: "Reports · Smart IT Service Desk" },
      {
        name: "description",
        content: "SLA compliance, resolution times, ticket volume and technician workload.",
      },
      { property: "og:title", content: "Reports · Smart IT Service Desk" },
      {
        property: "og:description",
        content: "SLA compliance, resolution times, ticket volume and technician workload.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportsPage,
});

function ReportsPage() {
  const { t, l, fmtNumber, fmtMonth, dir } = useI18n();
  const { tickets, users } = useDesk();
  const rtl = dir === "rtl";

  const sla = slaCompliancePct(tickets);
  const avgHours = avgResolutionHours(tickets);
  const rate = resolutionRatePct(tickets);
  const summary = summarizeTickets(tickets);

  // Counts come only from the tickets in the store. Month boundaries follow the school's time zone.
  const monthly = monthlyVolume(tickets, new Date(), SCHOOL.timeZone).map((m) => {
    const [y, mo] = parseMonthKey(m.key);
    return { month: fmtMonth(new Date(Date.UTC(y, mo - 1, 15, 12))), ...m };
  });
  const monthlyConfig = {
    created: { label: t.reports.created, color: "var(--chart-1)" },
    resolved: { label: t.reports.resolved, color: "var(--chart-4)" },
  } satisfies ChartConfig;

  const byCategory = countByCategory(tickets, TICKET_CATEGORIES).map((c) => ({
    name: l(TICKET_CATEGORIES.find((x) => x.id === c.id)?.name, t.common.unassignedReference),
    count: c.count,
  }));
  const categoryConfig = {
    count: { label: t.dashboard.total, color: "var(--chart-2)" },
  } satisfies ChartConfig;

  const technicians = technicianStats(tickets, users);

  return (
    <>
      <PageHeader
        title={t.reports.title}
        subtitle={t.reports.subtitle}
        actions={
          <span className="rounded-md border bg-card px-3 py-1.5 text-sm text-muted-foreground">
            {t.reports.period}
          </span>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t.reports.slaCompliance}
          value={`${fmtNumber(sla)}%`}
          hint={t.reports.slaHint}
          icon={Gauge}
          tone="primary"
        />
        <StatCard
          label={t.reports.avgResolution}
          value={t.reports.hours(fmtNumber(avgHours, 1))}
          hint={t.reports.avgResolutionHint}
          icon={Timer}
          tone="progress"
        />
        <StatCard
          label={t.reports.resolutionRate}
          value={`${fmtNumber(rate)}%`}
          hint={t.reports.resolutionRateHint}
          icon={CheckCircle2}
          tone="resolved"
        />
        <StatCard label={t.dashboard.overdue} value={fmtNumber(summary.overdue)} hint={t.dashboard.overdueHint} icon={AlertTriangle} tone="overdue" />
      </div>
      <Panel title={t.dashboard.statusDistribution} className="mt-6"><StatusDonut tickets={tickets} /></Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={t.reports.monthlyVolume}>
          <ChartContainer config={monthlyConfig} className="aspect-auto h-72 w-full">
            <BarChart data={monthly} margin={{ left: 0, right: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} reversed={rtl} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={32}
                orientation={rtl ? "right" : "left"}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                isAnimationActive={false}
                dataKey="created"
                fill="var(--color-created)"
                radius={[3, 3, 0, 0]}
              />
              <Bar
                isAnimationActive={false}
                dataKey="resolved"
                fill="var(--color-resolved)"
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </Panel>

        <Panel title={t.reports.byCategory}>
          <ChartContainer config={categoryConfig} className="aspect-auto h-72 w-full">
            <BarChart data={byCategory} layout="vertical" margin={{ left: 0, right: 8 }}>
              <CartesianGrid horizontal={false} />
              <XAxis
                type="number"
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                reversed={rtl}
              />
              <YAxis
                type="category"
                dataKey="name"
                tickLine={false}
                axisLine={false}
                width={150}
                orientation={rtl ? "right" : "left"}
                tick={{ textAnchor: "end" }}
              />
              <ChartTooltip content={<ChartTooltipContent hideLabel={false} />} />
              <Bar isAnimationActive={false} dataKey="count" fill="var(--color-count)" radius={3} />
            </BarChart>
          </ChartContainer>
        </Panel>
      </div>

      <Panel title={t.reports.technicianWorkload} className="mt-6" bodyClassName="p-0 sm:p-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>{t.reports.technician}</TableHead>
              <TableHead>{t.reports.active}</TableHead>
              <TableHead>{t.reports.overdue}</TableHead>
              <TableHead>{t.reports.resolvedCount}</TableHead>
              <TableHead>{t.reports.avgTime}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {technicians.map((r) => (
              <TableRow key={r.user.id}>
                <TableCell>
                  <p className="font-medium">{r.user.name}</p>
                  <p className="text-xs text-muted-foreground">{l(r.user.jobTitle)}</p>
                </TableCell>
                <TableCell className="tabular">{fmtNumber(r.active)}</TableCell>
                <TableCell
                  className={r.overdue ? "tabular font-medium text-status-overdue" : "tabular"}
                >
                  {fmtNumber(r.overdue)}
                </TableCell>
                <TableCell className="tabular">{fmtNumber(r.resolved)}</TableCell>
                <TableCell className="tabular whitespace-nowrap">
                  {r.avg === null ? "—" : t.reports.hours(fmtNumber(r.avg, 1))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </>
  );
}
