import { createFileRoute } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";
import { useMemo, useState } from "react";

import { AddAssetDialog } from "@/components/desk/AddAssetDialog";
import { AssetStatusBadge } from "@/components/desk/badges";
import { EmptyState } from "@/components/desk/EmptyState";
import { ALL, FilterSelect } from "@/components/desk/FilterSelect";
import { PageHeader } from "@/components/desk/PageHeader";
import { SearchInput } from "@/components/desk/SearchInput";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ASSET_CATEGORIES, DEPARTMENTS, lookup, useDesk } from "@/data/desk-store";
import { filterAssets } from "@/lib/filters";
import { useI18n } from "@/i18n/I18nProvider";
import { hasPermission } from "@/lib/permissions";
import { requirePermission } from "@/lib/require-permission";
import { cn } from "@/lib/utils";
import type { AssetStatus } from "@/types/desk";

export const Route = createFileRoute("/_authenticated/assets")({
  beforeLoad: () => requirePermission("view_assets"),
  head: () => ({
    meta: [
      { title: "Assets · Smart IT Service Desk" },
      {
        name: "description",
        content: "Virtual register of school laptops, displays, printers and network devices.",
      },
      { property: "og:title", content: "Assets · Smart IT Service Desk" },
      {
        property: "og:description",
        content: "Virtual register of school laptops, displays, printers and network devices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssetsPage,
});

const STATUSES: AssetStatus[] = ["in_use", "in_stock", "in_repair", "retired"];
const CHIP_DOT: Record<AssetStatus, string> = {
  in_use: "bg-status-resolved",
  in_stock: "bg-status-open",
  in_repair: "bg-status-progress",
  retired: "bg-status-closed",
};

function AssetsPage() {
  const { t, l, fmtNumber } = useI18n();
  const { assets, loading, error, role } = useDesk();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [department, setDepartment] = useState(ALL);

  const rows = useMemo(() => {
    return filterAssets(assets, { query, category, status, department });
  }, [assets, query, category, status, department]);

  const filtered = query || category !== ALL || status !== ALL || department !== ALL;
  const c = t.assets.columns;

  return (
    <>
      <PageHeader
        title={t.assets.title}
        subtitle={t.assets.subtitle}
        actions={
          hasPermission(role, "manage_assets") ? (
            <AddAssetDialog
              trigger={
                <Button>
                  <Plus aria-hidden />
                  {t.assets.add}
                </Button>
              }
            />
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-2 rounded-md border bg-card px-3 py-1.5 text-sm">
          {t.assets.total}
          <span className="tabular font-semibold">{fmtNumber(assets.length)}</span>
        </span>
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(status === s ? ALL : s)}
            aria-pressed={status === s}
            className={cn(
              "inline-flex items-center gap-2 rounded-md border bg-card px-3 py-1.5 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              status === s && "border-primary bg-accent",
            )}
          >
            <span className={cn("size-2 rounded-full", CHIP_DOT[s])} aria-hidden />
            {t.assetStatus[s]}
            <span className="tabular font-semibold">
              {fmtNumber(assets.filter((a) => a.status === s).length)}
            </span>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <SearchInput value={query} onChange={setQuery} placeholder={t.assets.searchPlaceholder} />
        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
          <FilterSelect
            label={t.assets.filterCategory}
            value={category}
            onChange={setCategory}
            options={ASSET_CATEGORIES.map((x) => ({ value: x.id, label: l(x.name) }))}
          />
          <FilterSelect
            label={t.assets.filterStatus}
            value={status}
            onChange={setStatus}
            options={STATUSES.map((s) => ({ value: s, label: t.assetStatus[s] }))}
          />
          <FilterSelect
            label={c.department}
            value={department}
            onChange={setDepartment}
            options={DEPARTMENTS.map((x) => ({ value: x.id, label: l(x.name) }))}
          />
          {filtered && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9"
              onClick={() => {
                setQuery("");
                setCategory(ALL);
                setStatus(ALL);
                setDepartment(ALL);
              }}
            >
              <X aria-hidden />
              {t.common.clearFilters}
            </Button>
          )}
        </div>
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
          <>
            <div className="hidden md:block">
              <Table className="min-w-[1200px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>{c.tag}</TableHead>
                    <TableHead>{c.name}</TableHead>
                    <TableHead>{c.category}</TableHead>
                    <TableHead>{c.brand}</TableHead>
                    <TableHead>{c.model}</TableHead>
                    <TableHead>{c.serial}</TableHead>
                    <TableHead>{c.department}</TableHead>
                    <TableHead>{c.location}</TableHead>
                    <TableHead>{c.assignedUser}</TableHead>
                    <TableHead>{c.status}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="ltr-text whitespace-nowrap font-mono text-xs font-medium">
                        {a.tag}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium">{a.name}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {l(lookup.assetCategory(a.categoryId)?.name, t.common.unassignedReference)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{a.brand}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {a.model}
                      </TableCell>
                      <TableCell className="ltr-text whitespace-nowrap font-mono text-xs text-muted-foreground">
                        {a.serialNumber}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {l(lookup.department(a.departmentId)?.name, t.common.unassignedReference)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {l(lookup.location(a.locationId)?.name, t.common.unassignedReference)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {lookup.user(a.assignedUserId)?.name ?? (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <AssetStatusBadge status={a.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="divide-y md:hidden">
              {rows.map((a) => (
                <li key={a.id} className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ltr-text font-mono text-xs font-medium">{a.tag}</span>
                    <AssetStatusBadge status={a.status} />
                  </div>
                  <p className="font-medium">{a.name}</p>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                    <dt className="text-muted-foreground">{c.category}</dt>
                    <dd>{l(lookup.assetCategory(a.categoryId)?.name, t.common.unassignedReference)}</dd>
                    <dt className="text-muted-foreground">
                      {c.brand} / {c.model}
                    </dt>
                    <dd>
                      {a.brand} {a.model}
                    </dd>
                    <dt className="text-muted-foreground">{c.serial}</dt>
                    <dd className="ltr-text font-mono">{a.serialNumber}</dd>
                    <dt className="text-muted-foreground">{c.department}</dt>
                    <dd>{l(lookup.department(a.departmentId)?.name, t.common.unassignedReference)}</dd>
                    <dt className="text-muted-foreground">{c.location}</dt>
                    <dd>{l(lookup.location(a.locationId)?.name, t.common.unassignedReference)}</dd>
                    <dt className="text-muted-foreground">{c.assignedUser}</dt>
                    <dd>{lookup.user(a.assignedUserId)?.name ?? "—"}</dd>
                  </dl>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
