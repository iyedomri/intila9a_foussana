import { resolveLocale, type Locale } from "./config";
import { ar } from "@/messages/ar";
import { fr, type Messages } from "@/messages/fr";

export const catalogs: Record<Locale, Messages> = { fr, ar };

export function messagesFor(locale: Locale): Messages {
  return catalogs[locale] ?? fr;
}

/**
 * Flattens a nested message catalog into dotted keys so function-style values
 * never reach React. A message that is itself a plain string passes through.
 */
function flattenMessages(
  value: unknown,
  prefix = "",
  target: Record<string, string> = {},
): Record<string, string> {
  if (typeof value === "string") {
    target[prefix] = value;
    return target;
  }

  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      flattenMessages(child, prefix ? `${prefix}.${key}` : key, target);
    }
  }

  return target;
}

const flattenedCatalogs: Record<Locale, Record<string, string>> = {
  fr: flattenMessages(catalogs.fr),
  ar: flattenMessages(catalogs.ar),
};

/**
 * Interpolates `{name}` placeholders. Missing parameters or unknown keys keep the
 * literal placeholder so a missing interpolation is visible instead of silent.
 */
export function interpolate(
  template: string,
  params?: Readonly<Record<string, string | number>>,
): string {
  if (!params) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined || value === null ? match : String(value);
  });
}

/**
 * Framework-neutral translator over the flattened catalog. It never throws:
 * an unknown key returns the key itself so tests fail loudly on typos.
 */
export function createTranslator(locale: Locale) {
  const primary = flattenedCatalogs[locale] ?? flattenedCatalogs.fr;
  const fallback = flattenedCatalogs.fr;

  function t(key: string, params?: Readonly<Record<string, string | number>>): string {
    const template = primary[key] ?? fallback[key];
    if (template === undefined) {
      return key;
    }
    return interpolate(template, params);
  }

  return { locale: resolveLocale(locale), t };
}
