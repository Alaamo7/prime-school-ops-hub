import { SearchX } from "lucide-react";

import { useI18n } from "@/i18n/I18nProvider";

export function EmptyState() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <SearchX className="size-8 text-muted-foreground" aria-hidden />
      <p className="text-sm font-medium text-foreground">{t.common.noResults}</p>
      <p className="text-xs text-muted-foreground">{t.common.noResultsHint}</p>
    </div>
  );
}
