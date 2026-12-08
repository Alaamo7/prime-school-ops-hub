import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";
import { useMemo, useState } from "react";

import { OverdueBadge, PriorityBadge, StatusBadge } from "@/components/desk/badges";
import { EmptyState } from "@/components/desk/EmptyState";
import { ALL, FilterSelect } from "@/components/desk/FilterSelect";
import { PageHeader } from "@/components/desk/PageHeader";
import { SearchInput } from "@/components/desk/SearchInput";
import { SortHeader, type SortDir } from "@/components/desk/SortHeader";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { DEPARTMENTS, lookup, TICKET_CATEGORIES, useDesk } from "@/data/desk-store";
import { useI18n } from "@/i18n/I18nProvider";
import { compareValues, filterTickets, PRIORITY_RANK, STATUS_RANK } from "@/lib/filters";
import { isOverdue } from "@/lib/ticket-rules";
import type { Ticket, TicketPriority, TicketStatus } from "@/types/desk";

export const Route = createFileRoute("/_authenticated/tickets/")({
  head: () => ({
    meta: [
      { title: "Tickets · Smart IT Service Desk" },
      { name: "description", content: "Search, filter and sort all school IT support tickets." },
      { property: "og:title", content: "Tickets · Smart IT Service Desk" },
      {
        property: "og:description",
        content: "Search, filter and sort all school IT support tickets.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TicketsPage,
});

type SortKey =
  | "id"
  | "subject"
  | "requester"
  | "department"
  | "location"
  | "category"
  | "priority"
  | "status"
  | "assignee"
  | "created";

const STATUSES: TicketStatus[] = ["open", "in_progress", "pending", "resolved", "closed"];
const PRIORITIES: TicketPriority[] = ["critical", "high", "medium", "low"];

function TicketsPage() {
  const { t, l, fmtDate, lang } = useI18n();
  const { tickets, users, directory, loading, error } = useDesk();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(ALL);
  const [priority, setPriority] = useState(ALL);
  const [category, setCategory] = useState(ALL);
  const [department, setDepartment] = useState(ALL);
  const [sortKey, setSortKey] = useState<SortKey>("created");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const onSort = (k: SortKey) => {
    if (k === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(k);
      setSortDir(k === "created" || k === "priority" ? "desc" : "asc");
    }
  };

  const rows = useMemo(() => {
    const sortValue: Record<SortKey, (tk: Ticket) => string | number> = {
      id: (tk) => Number(tk.id.replace(/\D/g, "")),
      subject: (tk) => tk.subject.toLowerCase(),
      requester: (tk) => lookup.user(tk.requesterId)?.name ?? lookup.name(tk.requesterId) ?? "",
      department: (tk) => l(lookup.department(tk.departmentId)?.name, t.common.unassignedReference),
      location: (tk) => l(lookup.location(tk.locationId)?.name, t.common.unassignedReference),
      category: (tk) => l(lookup.category(tk.categoryId)?.name, t.common.unassignedReference),
      priority: (tk) => PRIORITY_RANK[tk.priority],
      status: (tk) => STATUS_RANK[tk.status],
      assignee: (tk) => lookup.user(tk.assigneeId)?.name ?? lookup.name(tk.assigneeId) ?? "",
      created: (tk) => tk.createdAt,
    };
    const get = sortValue[sortKey];
    const requesterName = (id: string) => lookup.user(id)?.name ?? lookup.name(id) ?? "";
    return filterTickets(
      tickets,
      { query, status, priority, category, department },
      requesterName,
    ).sort((a, b) => compareValues(get(a), get(b), sortDir, lang));
  }, [
    tickets,
    users,
    directory,
    query,
    status,
    priority,
    category,
    department,
    sortKey,
    sortDir,
    l,
    lang,
    t.common.unassignedReference,
  ]);

  const filtered =
    query || status !== ALL || priority !== ALL || category !== ALL || department !== ALL;
  const clear = () => {
    setQuery("");
    setStatus(ALL);
    setPriority(ALL);
    setCategory(ALL);
    setDepartment(ALL);
  };

  const c = t.tickets.columns;
  const head = (key: SortKey, label: string, className?: string) => (
    <SortHeader
      label={label}
      column={key}
      sortKey={sortKey}
      sortDir={sortDir}
      onSort={onSort}
      className={className}
    />
  );

  return (
    <>
      <PageHeader
        title={t.tickets.title}
        subtitle={t.tickets.subtitle}
        actions={
          <Button asChild>
            <Link to="/tickets/new">
              <Plus aria-hidden />
              {t.nav.createTicket}
            </Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <SearchInput value={query} onChange={setQuery} placeholder={t.tickets.searchPlaceholder} />
        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
          <FilterSelect
            label={t.tickets.filterStatus}
            value={status}
            onChange={setStatus}
            options={[
              ...STATUSES.map((s) => ({ value: s, label: t.status[s] })),
              { value: "overdue", label: t.status.overdue },
            ]}
          />
          <FilterSelect
            label={t.tickets.filterPriority}
            value={priority}
            onChange={setPriority}
            options={PRIORITIES.map((p) => ({ value: p, label: t.priority[p] }))}
          />
          <FilterSelect
            label={t.tickets.filterCategory}
            value={category}
            onChange={setCategory}
            options={TICKET_CATEGORIES.map((x) => ({ value: x.id, label: l(x.name) }))}
          />
          <FilterSelect
            label={t.tickets.filterDepartment}
            value={department}
            onChange={setDepartment}
            options={DEPARTMENTS.map((x) => ({ value: x.id, label: l(x.name) }))}
          />
          {filtered && (
            <Button variant="ghost" size="sm" onClick={clear} className="h-9">
              <X aria-hidden />
              {t.common.clearFilters}
            </Button>
          )}
        </div>
      </div>

      <p className="mb-2 text-xs text-muted-foreground" aria-live="polite">
        {t.tickets.showing(rows.length, tickets.length)}
      </p>

      <div className="overflow-hidden rounded-lg border bg-card shadow-card">
        {loading ? (
          <p role="status" className="p-8 text-center text-sm text-muted-foreground">
            {t.common.loading}
          </p>
        ) : error ? (
          <p role="alert" className="p-8 text-center text-sm text-destructive">
            {error}
          </p>
        ) : rows.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            {/* Desktop / tablet table */}
            <div className="hidden md:block">
              <Table className="min-w-[1200px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    {head("id", c.id)}
                    {head("subject", c.subject)}
                    {head("requester", c.requester)}
                    {head("department", c.department)}
                    {head("location", c.location)}
                    {head("category", c.category)}
                    {head("priority", c.priority)}
                    {head("status", c.status)}
                    {head("assignee", c.assignee)}
                    {head("created", c.created)}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((tk) => {
                    const assignee =
                      lookup.user(tk.assigneeId)?.name ?? lookup.name(tk.assigneeId) ?? "";
                    return (
                      <TableRow key={tk.id}>
                        <TableCell className="ltr-text whitespace-nowrap font-mono text-xs text-muted-foreground">
                          <Link
                            to="/tickets/$ticketId"
                            params={{ ticketId: tk.id }}
                            className="hover:underline"
                          >
                            {tk.id}
                          </Link>
                        </TableCell>
                        <TableCell className="max-w-[18rem]">
                          <p className="truncate font-medium" dir="auto" title={tk.subject}>
                            <Link
                              to="/tickets/$ticketId"
                              params={{ ticketId: tk.id }}
                              className="hover:underline"
                            >
                              {tk.subject}
                            </Link>
                          </p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {lookup.user(tk.requesterId)?.name ?? lookup.name(tk.requesterId) ?? ""}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {l(
                            lookup.department(tk.departmentId)?.name,
                            t.common.unassignedReference,
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {l(lookup.location(tk.locationId)?.name, t.common.unassignedReference)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {l(lookup.category(tk.categoryId)?.name, t.common.unassignedReference)}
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
                        <TableCell className="whitespace-nowrap">
                          {assignee ? (
                            assignee
                          ) : (
                            <span className="text-muted-foreground italic">
                              {t.common.unassigned}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="tabular whitespace-nowrap text-muted-foreground">
                          {fmtDate(tk.createdAt)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile list */}
            <ul className="divide-y md:hidden">
              {rows.map((tk) => {
                const assignee =
                  lookup.user(tk.assigneeId)?.name ?? lookup.name(tk.assigneeId) ?? "";
                return (
                  <li key={tk.id} className="space-y-2 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="ltr-text font-mono text-xs text-muted-foreground">
                        <Link to="/tickets/$ticketId" params={{ ticketId: tk.id }}>
                          {tk.id}
                        </Link>
                      </span>
                      <PriorityBadge priority={tk.priority} />
                    </div>
                    <p className="font-medium leading-snug" dir="auto">
                      <Link to="/tickets/$ticketId" params={{ ticketId: tk.id }}>
                        {tk.subject}
                      </Link>
                    </p>
                    <div className="flex flex-wrap gap-1">
                      <StatusBadge status={tk.status} />
                      {isOverdue(tk) && <OverdueBadge />}
                    </div>
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                      <dt className="text-muted-foreground">{c.requester}</dt>
                      <dd>
                        {lookup.user(tk.requesterId)?.name ?? lookup.name(tk.requesterId) ?? ""}
                      </dd>
                      <dt className="text-muted-foreground">{c.department}</dt>
                      <dd>
                        {l(lookup.department(tk.departmentId)?.name, t.common.unassignedReference)}
                      </dd>
                      <dt className="text-muted-foreground">{c.location}</dt>
                      <dd>
                        {l(lookup.location(tk.locationId)?.name, t.common.unassignedReference)}
                      </dd>
                      <dt className="text-muted-foreground">{c.category}</dt>
                      <dd>
                        {l(lookup.category(tk.categoryId)?.name, t.common.unassignedReference)}
                      </dd>
                      <dt className="text-muted-foreground">{c.assignee}</dt>
                      <dd>{assignee || t.common.unassigned}</dd>
                      <dt className="text-muted-foreground">{c.created}</dt>
                      <dd className="tabular">{fmtDate(tk.createdAt)}</dd>
                    </dl>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
