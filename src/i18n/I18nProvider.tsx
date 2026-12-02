import { DirectionProvider } from "@radix-ui/react-direction";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { SCHOOL } from "@/data/mock/reference";
import { parseDate } from "@/lib/dates";
import type { Lang, Localized } from "@/types/desk";
import { ar } from "./ar";
import { en, type Dict } from "./en";

const STORAGE_KEY = "itsd.lang";
/** Cookie the server reads so the first page load already renders in the saved language. */
export const LANG_COOKIE = "itsd_lang";
const NO_DATE = "—";
const DICTS: Record<Lang, Dict> = { en, ar };
const LOCALES: Record<Lang, string> = { en: "en-GB", ar: "ar-EG-u-nu-latn" };

interface I18nValue {
  lang: Lang;
  dir: "ltr" | "rtl";
  t: Dict;
  setLang: (lang: Lang) => void;
  /** Pick the current-language value of a bilingual field. */
  l: (value: Localized | undefined, fallback?: string) => string;
  /** Formats a date; missing or invalid values show "—" (never 1970). */
  fmtDate: (value: string | null | undefined) => string;
  fmtDateTime: (value: string | null | undefined) => string;
  fmtMonth: (date: Date) => string;
  fmtNumber: (n: number, maxFractionDigits?: number) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function isLang(v: unknown): v is Lang {
  return v === "en" || v === "ar";
}

/** `initialLang` comes from the language cookie via the root loader (same on server and browser). */
export function I18nProvider({
  initialLang,
  children,
}: {
  initialLang: Lang;
  children: ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  // Older visits saved the choice only in localStorage; carry it over once.
  useEffect(() => {
    if (document.cookie.includes(`${LANG_COOKIE}=`)) return;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(saved) && saved !== initialLang) setLang(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const value = useMemo<I18nValue>(() => {
    const locale = LOCALES[lang];
    const tz = SCHOOL.timeZone;
    const date = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: tz,
    });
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
      l: (v, fallback = "") => v?.[lang] ?? fallback,
      fmtDate: (v) => {
        const d = parseDate(v);
        return d ? date.format(d) : NO_DATE;
      },
      fmtDateTime: (v) => {
        const d = parseDate(v);
        return d ? dateTime.format(d) : NO_DATE;
      },
      fmtMonth: (d) => month.format(d),
      fmtNumber: (n, max = 0) =>
        new Intl.NumberFormat(locale, { maximumFractionDigits: max }).format(n),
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
