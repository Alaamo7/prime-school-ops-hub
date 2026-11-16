import { DirectionProvider } from "@radix-ui/react-direction";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { SCHOOL } from "@/data/mock/reference";
import type { Lang, Localized } from "@/types/desk";
import { ar } from "./ar";
import { en, type Dict } from "./en";

const STORAGE_KEY = "itsd.lang";
const DICTS: Record<Lang, Dict> = { en, ar };
const LOCALES: Record<Lang, string> = { en: "en-GB", ar: "ar-EG-u-nu-latn" };

interface I18nValue {
  lang: Lang;
  dir: "ltr" | "rtl";
  t: Dict;
  setLang: (lang: Lang) => void;
  /** Pick the current-language value of a bilingual field. */
  l: (value: Localized) => string;
  fmtDate: (iso: string) => string;
  fmtDateTime: (iso: string) => string;
  fmtMonth: (date: Date) => string;
  fmtNumber: (n: number, maxFractionDigits?: number) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  // Read the saved choice after hydration so server and client render the same first frame.
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "ar") setLangState(saved);
  }, []);

  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo<I18nValue>(() => {
    const locale = LOCALES[lang];
    const tz = SCHOOL.timeZone;
    const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: tz });
    const dateTime = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: tz,
    });
    const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: tz });
    return {
      lang,
      dir,
      t: DICTS[lang],
      setLang,
      l: (v) => v[lang],
      fmtDate: (iso) => date.format(new Date(iso)),
      fmtDateTime: (iso) => dateTime.format(new Date(iso)),
      fmtMonth: (d) => month.format(d),
      fmtNumber: (n, max = 0) => new Intl.NumberFormat(locale, { maximumFractionDigits: max }).format(n),
    };
  }, [lang, dir, setLang]);

  return (
    <I18nContext.Provider value={value}>
      <DirectionProvider dir={dir}>{children}</DirectionProvider>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
