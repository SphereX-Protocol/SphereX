"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { en, type TranslationDict, type TranslationKey } from "./translations/en";
import { id, ms } from "./translations/asean";
import { ar, kk, tg, uz } from "./translations/corridor";
import { de, ja, ko, tr } from "./translations/global";

export type LocaleCode =
  | "en"
  | "ms"
  | "id"
  | "tg"
  | "ar"
  | "kk"
  | "uz"
  | "tr"
  | "de"
  | "ja"
  | "ko";

export interface LocaleMeta {
  code: LocaleCode;
  nativeName: string;
  englishName: string;
  countries: string;
  dir: "ltr" | "rtl";
}

export const LOCALE_LIST: LocaleMeta[] = [
  { code: "en", nativeName: "English", englishName: "English", countries: "UK · SG · Global", dir: "ltr" },
  { code: "ms", nativeName: "Bahasa Melayu", englishName: "Malay", countries: "MY · BN", dir: "ltr" },
  { code: "id", nativeName: "Bahasa Indonesia", englishName: "Indonesian", countries: "ID", dir: "ltr" },
  { code: "tg", nativeName: "Тоҷикӣ", englishName: "Tajik", countries: "TJ", dir: "ltr" },
  { code: "ar", nativeName: "العربية", englishName: "Arabic", countries: "AE · QA · SA · BH", dir: "rtl" },
  { code: "kk", nativeName: "Қазақша", englishName: "Kazakh", countries: "KZ", dir: "ltr" },
  { code: "uz", nativeName: "Oʻzbekcha", englishName: "Uzbek", countries: "UZ", dir: "ltr" },
  { code: "tr", nativeName: "Türkçe", englishName: "Turkish", countries: "TR", dir: "ltr" },
  { code: "de", nativeName: "Deutsch", englishName: "German", countries: "DE", dir: "ltr" },
  { code: "ja", nativeName: "日本語", englishName: "Japanese", countries: "JP", dir: "ltr" },
  { code: "ko", nativeName: "한국어", englishName: "Korean", countries: "KR", dir: "ltr" },
];

const DICTS: Record<LocaleCode, TranslationDict> = {
  en,
  ms,
  id,
  tg,
  ar,
  kk,
  uz,
  tr,
  de,
  ja,
  ko,
};

const LOCALE_STORAGE_KEY = "spherex-locale-v1";
const VALID_CODES = new Set<LocaleCode>(LOCALE_LIST.map((l) => l.code));

function isLocaleCode(raw: string | null | undefined): raw is LocaleCode {
  return Boolean(raw && VALID_CODES.has(raw as LocaleCode));
}

function detectBrowserLocale(): LocaleCode {
  if (typeof navigator === "undefined") return "en";
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of langs) {
    const base = tag?.toLowerCase().split("-")[0];
    if (isLocaleCode(base)) return base;
  }
  return "en";
}

interface I18nContextValue {
  locale: LocaleCode;
  meta: LocaleMeta;
  dir: "ltr" | "rtl";
  isRtl: boolean;
  setLocale: (next: LocaleCode) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (isLocaleCode(saved)) {
        setLocaleState(saved);
        return;
      }
    } catch {
      // ignore storage issues
    }
    const detected = detectBrowserLocale();
    if (detected !== "en") setLocaleState(detected);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const meta = LOCALE_LIST.find((l) => l.code === locale) ?? LOCALE_LIST[0];
    document.documentElement.lang = locale;
    document.documentElement.dir = meta.dir;
  }, [locale]);

  const setLocale = useCallback((next: LocaleCode) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      let text = DICTS[locale]?.[key] ?? en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replaceAll(`{${k}}`, String(v));
        }
      }
      return text;
    },
    [locale]
  );

  const meta = useMemo(
    () => LOCALE_LIST.find((l) => l.code === locale) ?? LOCALE_LIST[0],
    [locale]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      meta,
      dir: meta.dir,
      isRtl: meta.dir === "rtl",
      setLocale,
      t,
    }),
    [locale, meta, setLocale, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
