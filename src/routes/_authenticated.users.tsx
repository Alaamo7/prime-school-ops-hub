import { createFileRoute } from "@tanstack/react-router";
import { Info } from "lucide-react";
import { useMemo, useState } from "react";

import { RoleBadge } from "@/components/desk/badges";
import { EmptyState } from "@/components/desk/EmptyState";
import { ALL, FilterSelect } from "@/components/desk/FilterSelect";
import { PageHeader } from "@/components/desk/PageHeader";
import { SearchInput } from "@/components/desk/SearchInput";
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
import { cn } from "@/lib/utils";
import { requirePermission } from "@/lib/require-permission";
import type { Role } from "@/types/desk";

export const Route = createFileRoute("/_authenticated/users")({
  beforeLoad: () => requirePermission("view_users"),
  head: () => ({
    meta: [
      { title: "User Management · Smart IT Service Desk" },
      {
        name: "description",
        content: "Admins, IT managers, technicians and staff in the school service desk.",
      },
      { property: "og:title", content: "User Management · Smart IT Service Desk" },
      {
        property: "og:description",
        content: "Admins, IT managers, technicians and staff in the school service desk.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UsersPage,
});

const ROLES: Role[] = ["admin", "it_manager", "technician", "staff"];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

function UsersPage() {
  const { t, l, fmtNumber } = useI18n();
  const { users, tickets, loading, error } = useDesk();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState(ALL);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (role !== ALL && u.role !== role) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, query, role]);

  const ticketCount = (id: string) =>
    tickets.filter((tk) => tk.requesterId === id || tk.assigneeId === id).length;
  const c = t.users.columns;

  return (
    <>
      <PageHeader title={t.users.title} subtitle={t.users.subtitle} />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ROLES.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={role === r}
            onClick={() => setRole(role === r ? ALL : r)}
            className={cn(
              "rounded-lg border bg-card p-4 text-start shadow-card transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              role === r && "border-primary ring-1 ring-primary",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <RoleBadge role={r} />
              <span className="tabular text-2xl font-semibold">
                {fmtNumber(users.filter((u) => u.role === r).length)}
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{t.roleDescription[r]}</p>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput value={query} onChange={setQuery} placeholder={t.users.searchPlaceholder} />
        <FilterSelect
          label={t.users.filterRole}
          value={role}
          onChange={setRole}
          options={ROLES.map((r) => ({ value: r, label: t.role[r] }))}
        />
        <p className="text-xs text-muted-foreground sm:ms-auto">{t.users.people(rows.length)}</p>
      </div>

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
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>{c.name}</TableHead>
                <TableHead>{c.role}</TableHead>
                <TableHead className="hidden md:table-cell">{c.department}</TableHead>
                <TableHead className="hidden lg:table-cell">{c.jobTitle}</TableHead>
                <TableHead className="hidden sm:table-cell">{c.tickets}</TableHead>
                <TableHead>{c.status}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span
                        className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
                        aria-hidden
                      >
                        {initials(u.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{u.name}</p>
                        <p className="ltr-text truncate text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <RoleBadge role={u.role} />
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                    {l(lookup.department(u.departmentId)?.name, t.common.unassignedReference)}
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-muted-foreground lg:table-cell">
                    {l(u.jobTitle)}
                  </TableCell>
                  <TableCell className="tabular hidden sm:table-cell">
                    {fmtNumber(ticketCount(u.id))}
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-xs font-medium",
                        u.active ? "text-status-resolved" : "text-muted-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          u.active ? "bg-status-resolved" : "bg-status-closed",
                        )}
                        aria-hidden
                      />
                      {u.active ? t.users.active : t.users.inactive}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <Info className="size-3.5 shrink-0" aria-hidden />
        {t.users.accountsNote}
      </p>
    </>
  );
}
