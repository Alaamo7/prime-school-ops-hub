import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  CircleDot,
  Clock,
  Inbox,
  PauseCircle,
  Plus,
} from "lucide-react";

import { OverdueBadge, PriorityBadge, StatusBadge } from "@/components/desk/badges";
import { PageHeader } from "@/components/desk/PageHeader";
import { Panel } from "@/components/desk/Panel";
import { StatCard } from "@/components/desk/StatCard";
import { PriorityBars, StatusDonut } from "@/components/desk/TicketDistributions";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { lookup, useDesk } from "@/data/desk-store";
import { useI18n } from "@/i18n/I18nProvider";
import { isOverdue, summarizeTickets } from "@/lib/ticket-rules";
import { avgResolutionHours, slaCompliancePct } from "@/lib/report-stats";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Dashboard · Smart IT Service Desk" },
      {
        name: "description",
        content: "Overview of school IT tickets, workload, priorities and recent support activity.",
      },
      { property: "og:title", content: "Dashboard · Smart IT Service Desk" },
      {
        property: "og:description",
        content: "Overview of school IT tickets, workload, priorities and recent support activity.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { t, fmtNumber, fmtDate, fmtDateTime, l } = useI18n();
  const { tickets, activity, loading, error } = useDesk();
  const summary = summarizeTickets(tickets);
  const recent = [...tickets].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  return (
    <>
      <PageHeader
        title={t.dashboard.title}
        subtitle={t.dashboard.subtitle}
        actions={
          <Button asChild>
            <Link to="/tickets/new">
              <Plus aria-hidden />
              {t.nav.createTicket}
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <StatCard
          label={t.dashboard.total}
          value={fmtNumber(summary.total)}
          hint={t.dashboard.totalHint}
          icon={Inbox}
        />
        <StatCard
          label={t.dashboard.open}
          value={fmtNumber(summary.open)}
          hint={t.dashboard.openHint}
          icon={CircleDot}
          tone="open"
        />
        <StatCard
          label={t.dashboard.inProgress}
          value={fmtNumber(summary.inProgress)}
          hint={t.dashboard.inProgressHint}
          icon={Clock}
          tone="progress"
        />
        <StatCard
          label={t.dashboard.pending}
          value={fmtNumber(summary.pending)}
          hint={t.dashboard.pendingHint}
          icon={PauseCircle}
          tone="hold"
        />
        <StatCard
          label={t.dashboard.resolved}
          value={fmtNumber(summary.resolved)}
          hint={t.dashboard.resolvedHint}
          icon={CheckCircle2}
          tone="resolved"
        />
        <StatCard
          label={t.dashboard.closed}
          value={fmtNumber(summary.closed)}
          hint={t.dashboard.closedHint}
          icon={Archive}
          tone="closed"
        />
        <StatCard
          label={t.dashboard.overdue}
          value={fmtNumber(summary.overdue)}
          hint={t.dashboard.overdueHint}
          icon={AlertTriangle}
          tone="overdue"
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <StatCard
          label={t.reports.slaCompliance}
          value={`${fmtNumber(slaCompliancePct(tickets))}%`}
          hint={t.reports.slaHint}
          icon={CheckCircle2}
        />
        <StatCard
          label={t.reports.avgResolution}
          value={t.reports.hours(fmtNumber(avgResolutionHours(tickets), 1))}
          hint={t.reports.avgResolutionHint}
          icon={Clock}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={t.dashboard.statusDistribution}>
          <StatusDonut tickets={tickets} />
        </Panel>
        <Panel
          title={t.dashboard.priorityDistribution}
          description={t.dashboard.ticketCount(tickets.length)}
        >
          <PriorityBars tickets={tickets} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel
          title={t.dashboard.recentTickets}
          className="xl:col-span-2"
          bodyClassName="p-0 sm:p-0"
          actions={
            <Button asChild variant="ghost" size="sm" className="-my-1">
              <Link to="/tickets">{t.common.viewAll}</Link>
            </Button>
          }
        >
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>{t.tickets.columns.id}</TableHead>
                <TableHead>{t.tickets.columns.subject}</TableHead>
                <TableHead className="hidden 2xl:table-cell">
                  {t.tickets.columns.department}
                </TableHead>
                <TableHead>{t.tickets.columns.priority}</TableHead>
                <TableHead>{t.tickets.columns.status}</TableHead>
                <TableHead className="hidden sm:table-cell">{t.tickets.columns.created}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    {t.common.loading}
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={6} role="alert" className="py-8 text-center text-destructive">
                    {error}
                  </TableCell>
                </TableRow>
              ) : recent.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    {t.common.noResults}
                  </TableCell>
                </TableRow>
              ) : (
                recent.map((tk) => (
                  <TableRow key={tk.id}>
                    <TableCell className="ltr-text whitespace-nowrap font-mono text-xs text-muted-foreground">
                      <Link to="/tickets/$ticketId" params={{ ticketId: tk.id }}>
                        {tk.id}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-[14rem]">
                      <p className="truncate font-medium">{tk.subject}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {lookup.user(tk.requesterId)?.name ?? lookup.name(tk.requesterId)}
                      </p>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground 2xl:table-cell">
                      {l(lookup.department(tk.departmentId)?.name, t.common.unassignedReference)}
                    </TableCell>
                    <TableCell>
                      <PriorityBadge priority={tk.priority} />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <StatusBadge status={tk.status} />
                        {isOverdue(tk) && <OverdueBadge />}
                      </div>
                    </TableCell>
                    <TableCell className="tabular hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                      {fmtDate(tk.createdAt)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Panel>

        <Panel title={t.dashboard.recentActivity}>
          {activity.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.dashboard.noActivity}</p>
          ) : (
            <ol className="relative space-y-4 border-s ps-5">
              {activity.slice(0, 8).map((a) => {
                const actor = lookup.user(a.actorId)?.name ?? "";
                const text =
                  a.type === "status_changed"
                    ? t.activity.status_changed(
                        actor,
                        a.ticketId,
                        t.status[a.toStatus ?? "in_progress"],
                      )
                    : t.activity[a.type](actor, a.ticketId);
                return (
                  <li key={a.id} className="relative">
                    <span
                      className="absolute -start-[1.6rem] top-1 size-2.5 rounded-full border-2 border-card bg-primary"
                      aria-hidden
                    />
                    <p className="text-sm leading-snug">{text}</p>
                    <p className="tabular mt-0.5 text-xs text-muted-foreground">
                      {fmtDateTime(a.at)}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>
      </div>
    </>
  );
}
