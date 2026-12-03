import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  getDefaultLocaleForLocation,
  isSupportedLocale,
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
  translate,
  type SupportedLocale,
  type TranslationKey,
} from "@shared/i18n";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

const STORAGE_KEY = "faithful-hearts-locale";
const RTL_LOCALES = new Set<SupportedLocale>(["ar"]);

type LocaleContextValue = {
  locale: SupportedLocale;
  source: "country" | "manual";
  countryCode: string | null;
  locales: readonly SupportedLocale[];
  localeLabels: Record<SupportedLocale, string>;
  isSaving: boolean;
  t: (key: TranslationKey) => string;
  setLocale: (locale: SupportedLocale) => Promise<void>;
  useCountryLocale: () => Promise<void>;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

function getBrowserLocale(): SupportedLocale {
  if (typeof navigator === "undefined") return "en";
  const language = navigator.language?.split("-")[0] ?? "en";
  return isSupportedLocale(language) ? language : "en";
}

function getStoredLocale(): SupportedLocale | null {
  if (typeof window === "undefined") return null;
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return saved && isSupportedLocale(saved) ? saved : null;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, loading } = useAuth();
  const stored = getStoredLocale();
  const [locale, setLocaleState] = useState<SupportedLocale>(() => stored ?? getBrowserLocale());
  const [source, setSource] = useState<"country" | "manual">(stored ? "manual" : "country");
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const localeQuery = trpc.locale.get.useQuery(undefined, { enabled: isAuthenticated && !loading, retry: false });
  const setLocaleMutation = trpc.locale.set.useMutation();

  const applyLocale = useCallback((next: SupportedLocale) => {
    setLocaleState(next);
    if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, next);
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
      document.documentElement.dir = RTL_LOCALES.has(next) ? "rtl" : "ltr";
    }
  }, []);

  useEffect(() => {
    if (!localeQuery.data) return;
    setSource(localeQuery.data.source);
    setCountryCode(localeQuery.data.countryCode);
    applyLocale(localeQuery.data.locale);
  }, [applyLocale, localeQuery.data]);

  useEffect(() => {
    if (!user?.location || source === "manual") return;
    const detected = getDefaultLocaleForLocation(user.location);
    setCountryCode(detected.countryCode);
    applyLocale(detected.locale);
  }, [applyLocale, source, user?.location]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = locale;
    document.documentElement.dir = RTL_LOCALES.has(locale) ? "rtl" : "ltr";
  }, [locale]);

  const setLocale = useCallback(async (next: SupportedLocale) => {
    const previousLocale = locale;
    const previousSource = source;
    const previousCountryCode = countryCode;
    applyLocale(next);
    setSource("manual");
    try {
      await setLocaleMutation.mutateAsync({ locale: next, source: "manual" });
    } catch (error) {
      applyLocale(previousLocale);
      setSource(previousSource);
      setCountryCode(previousCountryCode);
      throw error;
    }
  }, [applyLocale, countryCode, locale, setLocaleMutation, source]);

  const useCountryLocale = useCallback(async () => {
    const detected = getDefaultLocaleForLocation(user?.location);
    const previousLocale = locale;
    const previousSource = source;
    const previousCountryCode = countryCode;
    applyLocale(detected.locale);
    setSource("country");
    setCountryCode(detected.countryCode);
    try {
      await setLocaleMutation.mutateAsync({ source: "country" });
    } catch (error) {
      applyLocale(previousLocale);
      setSource(previousSource);
      setCountryCode(previousCountryCode);
      throw error;
    }
  }, [applyLocale, countryCode, locale, setLocaleMutation, source, user?.location]);

  const value = useMemo<LocaleContextValue>(() => ({
    locale,
    source,
    countryCode,
    locales: SUPPORTED_LOCALES,
    localeLabels: LOCALE_LABELS,
    isSaving: setLocaleMutation.isPending,
    t: (key) => translate(locale, key),
    setLocale,
    useCountryLocale,
  }), [countryCode, locale, setLocale, setLocaleMutation.isPending, source, useCountryLocale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale must be used inside LocaleProvider");
  return value;
}
