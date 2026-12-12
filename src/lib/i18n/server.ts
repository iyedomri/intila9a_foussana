import "server-only";

import { cookies } from "next/headers";

import {
  LOCALE_COOKIE,
  resolveLocale,
  type Locale,
} from "@/lib/i18n/config";

/**
 * Reads the language cookie in a Server Component. Falls back to French when the
 * cookie is absent or when called outside a request scope (e.g. unit tests).
 */
export async function getRequestLocale(): Promise<Locale> {
  try {
    const store = await cookies();
    return resolveLocale(store.get(LOCALE_COOKIE)?.value);
  } catch {
    return resolveLocale(undefined);
  }
}
