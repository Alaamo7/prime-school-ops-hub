import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Eye } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/desk/EmptyState";
import { PageHeader } from "@/components/desk/PageHeader";
import { SearchInput } from "@/components/desk/SearchInput";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { lookup, TICKET_CATEGORIES } from "@/data/desk-store";
import { KB_ARTICLES } from "@/data/mock/knowledge";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import type { KbArticle } from "@/types/desk";

export const Route = createFileRoute("/_authenticated/knowledge-base")({
  head: () => ({
    meta: [
      { title: "Knowledge Base · Smart IT Service Desk" },
      {
        name: "description",
        content: "Self-help guides for common school IT issues in English and Arabic.",
      },
      { property: "og:title", content: "Knowledge Base · Smart IT Service Desk" },
      {
        property: "og:description",
        content: "Self-help guides for common school IT issues in English and Arabic.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: KnowledgeBasePage,
});

function KnowledgeBasePage() {
  const { t, l, fmtDate, fmtNumber } = useI18n();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [openArticle, setOpenArticle] = useState<KbArticle | null>(null);

  const topics = TICKET_CATEGORIES.filter((c) => KB_ARTICLES.some((a) => a.categoryId === c.id));

  const articles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KB_ARTICLES.filter((a) => {
      if (topic && a.categoryId !== topic) return false;
      if (!q) return true;
      return [a.title.en, a.title.ar, a.summary.en, a.summary.ar].some((v) =>
        v.toLowerCase().includes(q),
      );
    }).sort((a, b) => b.views - a.views);
  }, [query, topic]);

  return (
    <>
      <PageHeader title={t.kb.title} subtitle={t.kb.subtitle} />

      <div className="mb-5 space-y-3">
        <SearchInput value={query} onChange={setQuery} placeholder={t.kb.searchPlaceholder} />
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.tickets.filterCategory}>
          {[
            { id: null, label: t.kb.allTopics },
            ...topics.map((c) => ({ id: c.id, label: l(c.name) })),
          ].map((c) => (
            <button
              key={c.id ?? "all"}
              type="button"
              aria-pressed={topic === c.id}
              onClick={() => setTopic(c.id)}
              className={cn(
                "rounded-full border bg-card px-3 py-1 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                topic === c.id &&
                  "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {articles.length === 0 ? (
        <div className="rounded-lg border bg-card">
          <EmptyState />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {articles.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setOpenArticle(a)}
              className="group flex flex-col rounded-lg border bg-card p-5 text-start shadow-card transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                <BookOpen className="size-3" aria-hidden />
                {l(lookup.category(a.categoryId)?.name, t.common.unassignedReference)}
              </span>
              <h2 className="font-semibold leading-snug group-hover:text-primary">{l(a.title)}</h2>
              <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{l(a.summary)}</p>
              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <span>{t.kb.updated(fmtDate(a.updatedAt))}</span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="size-3.5" aria-hidden />
                  {t.kb.views(fmtNumber(a.views))}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      <Dialog open={openArticle !== null} onOpenChange={(o) => !o && setOpenArticle(null)}>
        <DialogContent className="sm:max-w-lg">
          {openArticle && (
            <>
              <DialogHeader className="text-start sm:text-start">
                <DialogTitle>{l(openArticle.title)}</DialogTitle>
                <DialogDescription>{l(openArticle.summary)}</DialogDescription>
              </DialogHeader>
              <div>
                <h3 className="mb-2 text-sm font-semibold">{t.kb.steps}</h3>
                <ol className="space-y-2">
                  {openArticle.steps.map((s, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {i + 1}
                      </span>
                      <span className="pt-0.5">{l(s)}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="rounded-md bg-surface-sunken p-3 text-sm text-muted-foreground">
                {t.kb.stillStuck}
                <Button asChild size="sm" className="mt-2 w-full sm:w-auto">
                  <Link to="/tickets/new" onClick={() => setOpenArticle(null)}>
                    {t.nav.createTicket}
                  </Link>
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
