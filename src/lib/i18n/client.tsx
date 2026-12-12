"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";

import { resolveLocale, type Locale } from "@/lib/i18n/config";
import { createTranslator, messagesFor } from "@/lib/i18n/messages";
import type { Messages } from "@/messages/fr";

export type Translate = (
  key: string,
  params?: Readonly<Record<string, string | number>>,
) => string;

export interface I18nContextValue {
  readonly locale: Locale;
  readonly dir: "ltr" | "rtl";
  readonly messages: Messages;
  readonly t: Translate;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  locale,
  children,
}: Readonly<{ locale: Locale; children: ReactNode }>): ReactNode {
  const value = useMemo<I18nContextValue>(() => {
    const safeLocale = resolveLocale(locale);
    const { t } = createTranslator(safeLocale);
    return {
      locale: safeLocale,
      dir: safeLocale === "ar" ? "rtl" : "ltr",
      messages: messagesFor(safeLocale),
      t,
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Safe in any client component; outside a provider callers get the French API. */
export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  const fallback = useMemo<I18nContextValue>(() => {
    const { t } = createTranslator("fr");
    return { locale: "fr", dir: "ltr", messages: messagesFor("fr"), t };
  }, []);

  return context ?? fallback;
}

export function useLocale(): Locale {
  return useI18n().locale;
}

export function useTranslate(): Translate {
  return useI18n().t;
}

/**
 * Persists the language choice to the cookie that the root layout reads on the
 * next request. The cookie is not a security boundary: it only selects text.
 */
export function persistLocale(locale: Locale): void {
  if (typeof document === "undefined") {
    return;
  }

  const oneYear = 60 * 60 * 24 * 365;
  document.cookie = `intila9a_locale=${encodeURIComponent(locale)}; Max-Age=${oneYear}; Path=/; SameSite=Lax`;
}

export function useLocaleSwitcher(): {
  readonly locale: Locale;
  readonly switchLocale: (next: Locale) => void;
} {
  const { locale } = useI18n();

  const switchLocale = useCallback((next: Locale) => {
    // Optimistic local write keeps the choice even if the request is rejected
    // (for example a stale page after a deploy); the server endpoint refreshes
    // the same cookie with its production attributes.
    persistLocale(next);
    void fetch("/api/v1/locale", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: next }),
      keepalive: true,
    })
      .catch(() => undefined)
      .finally(() => {
        // A hard navigation re-renders the whole tree (including the dir/lang
        // attributes on <html>) without relying on React state in the root layout.
        window.location.reload();
      });
  }, []);

  return { locale, switchLocale };
}
