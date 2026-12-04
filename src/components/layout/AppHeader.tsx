import { Database, Languages } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useI18n } from "@/i18n/I18nProvider";
import { useDesk } from "@/data/desk-store";
import { getSupabase } from "@/data/supabase";

export function AppHeader() {
  const { t, lang, setLang } = useI18n();
  const { configured } = useDesk();
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-card/95 px-3 backdrop-blur sm:px-4">
      <SidebarTrigger aria-label={t.nav.toggleSidebar} className="rtl:-scale-x-100" />
      <Separator orientation="vertical" className="mx-1 h-5" />
      <p className="hidden min-w-0 truncate text-sm text-muted-foreground md:block">
        {t.app.tagline}
      </p>
      <div className="ms-auto flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await getSupabase().auth.signOut();
            window.location.assign("/login");
          }}
        >
          {lang === "ar" ? "تسجيل الخروج" : "Sign out"}
        </Button>
        <span
          title={configured ? t.app.databaseReady : t.app.sampleDataHint}
          className="hidden items-center gap-1.5 rounded-md bg-accent px-2 py-1 text-xs font-medium text-accent-foreground sm:inline-flex"
        >
          <Database className="size-3.5" aria-hidden />
          {configured ? t.app.databaseReady : t.app.sampleData}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLang(lang === "en" ? "ar" : "en")}
          aria-label={t.lang.label}
          lang={lang === "en" ? "ar" : "en"}
        >
          <Languages aria-hidden />
          {t.lang.switchTo}
        </Button>
      </div>
    </header>
  );
}
