import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { TableHead } from "@/components/ui/table";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";

export type SortDir = "asc" | "desc";

export function SortHeader<K extends string>({
  label,
  column,
  sortKey,
  sortDir,
  onSort,
  className,
}: {
  label: string;
  column: K;
  sortKey: K;
  sortDir: SortDir;
  onSort: (k: K) => void;
  className?: string | undefined;
}) {
  const { t } = useI18n();
  const active = sortKey === column;
  const Icon = !active ? ArrowUpDown : sortDir === "asc" ? ArrowUp : ArrowDown;
  return (
    <TableHead
      aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
      className={cn("whitespace-nowrap", className)}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cn(
          "-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 text-start font-medium hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          active && "text-foreground",
        )}
      >
        {label}
        <Icon className={cn("size-3.5", !active && "opacity-40")} aria-hidden />
        {active && (
          <span className="sr-only">
            ({sortDir === "asc" ? t.common.sortAsc : t.common.sortDesc})
          </span>
        )}
      </button>
    </TableHead>
  );
}
