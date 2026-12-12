// Framework-neutral locale configuration shared by server and client code.
export const LOCALES = ["fr", "ar"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "fr";

/** Cookie that stores the visitor's language choice for one year. */
export const LOCALE_COOKIE = "intila9a_locale";

export const LOCALE_LABELS: Record<Locale, { readonly native: string; readonly short: string }> = {
  fr: { native: "Français", short: "FR" },
  ar: { native: "العربية", short: "ع" },
};

export type TextDirection = "ltr" | "rtl";

export const LOCALE_DIRECTIONS: Record<Locale, TextDirection> = {
  fr: "ltr",
  ar: "rtl",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Resolves any stored/requested value to a supported locale, defaulting to French. */
export function resolveLocale(value: unknown): Locale {
  if (isLocale(value)) {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized.startsWith("ar")) return "ar";
    if (normalized.startsWith("fr")) return "fr";
  }

  return DEFAULT_LOCALE;
}

export function directionFor(locale: Locale): TextDirection {
  return LOCALE_DIRECTIONS[locale];
}

export function htmlLangFor(locale: Locale): string {
  return locale === "ar" ? "ar-TN" : "fr-TN";
}

export function intlLocaleFor(locale: Locale): string {
  return locale === "ar" ? "ar-TN-u-nu-latn" : "fr-TN";
}
