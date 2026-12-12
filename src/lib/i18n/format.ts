import { intlLocaleFor, type Locale } from "@/lib/i18n/config";

export function formatFileSize(bytes: number, locale: Locale = "fr"): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return locale === "ar" ? "0 ك.ب" : "0 Ko";
  }

  if (bytes < 1024) {
    return locale === "ar" ? `${bytes} بايت` : `${bytes} o`;
  }

  if (bytes < 1024 * 1024) {
    return locale === "ar"
      ? `${(bytes / 1024).toFixed(1)} ك.ب`
      : `${(bytes / 1024).toFixed(1)} Ko`;
  }

  return locale === "ar"
    ? `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`
    : `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function toDate(input: string | Date): Date | null {
  const date = input instanceof Date ? input : new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(input: string | Date, locale: Locale = "fr"): string {
  const date = toDate(input);
  if (!date) return typeof input === "string" ? input : "";

  try {
    return date.toLocaleDateString(intlLocaleFor(locale), {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatDateTime(input: string | Date, locale: Locale = "fr"): string {
  const date = toDate(input);
  if (!date) return typeof input === "string" ? input : "";

  try {
    return date.toLocaleDateString(intlLocaleFor(locale), {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return date.toISOString();
  }
}

export function formatLongDateTime(input: string | Date, locale: Locale = "fr"): string {
  const date = toDate(input);
  if (!date) return typeof input === "string" ? input : "";

  try {
    return date.toLocaleDateString(intlLocaleFor(locale), {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return date.toISOString();
  }
}

export function formatTime(input: string | Date, locale: Locale = "fr"): string {
  const date = toDate(input);
  if (!date) return typeof input === "string" ? input : "";

  try {
    return date.toLocaleTimeString(intlLocaleFor(locale), {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return date.toISOString();
  }
}
