import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ar } from "./ar";
import { en } from "./en";
import { ur } from "./ur";
import { hi } from "./hi";
import { id } from "./id";
import { tr } from "./tr";
import { fr } from "./fr";
import { bn } from "./bn";
import { LOCALE_META, LOCALES, type Locale } from "./types";
import type { UIDict } from "./types";

const DICTS: Record<Locale, UIDict> = { ar, en, ur, hi, id, tr, fr, bn };

type Ctx = { locale: Locale; dict: UIDict; setLocale: (l: Locale) => void; dir: "ltr" | "rtl" };
const I18nCtx = createContext<Ctx | null>(null);

const STORAGE_KEY = "eshfaa-locale";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? (localStorage.getItem(STORAGE_KEY) as Locale | null) : null;
    if (saved && LOCALES.includes(saved)) setLocaleState(saved);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = locale;
    document.documentElement.dir = LOCALE_META[locale].dir;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, l);
  }, []);

  const value = useMemo<Ctx>(() => ({ locale, dict: DICTS[locale], setLocale, dir: LOCALE_META[locale].dir }), [locale, setLocale]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useT() {
  const ctx = useContext(I18nCtx);
  if (!ctx) throw new Error("useT must be inside LanguageProvider");
  return ctx;
}

export { LOCALES, LOCALE_META };
export type { Locale };
