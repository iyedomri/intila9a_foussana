import "server-only";

import { cookies } from "next/headers";

import { THEME_COOKIE_NAME, resolveTheme, type Theme } from "@/lib/theme/config";

/**
 * Reads the appearance cookie in a Server Component. Returns `null` when no
 * choice was made, which lets the stylesheet follow the operating system.
 * Also returns `null` outside a request scope (e.g. unit tests).
 */
export async function getRequestTheme(): Promise<Theme | null> {
  try {
    const store = await cookies();
    const value = store.get(THEME_COOKIE_NAME)?.value;
    return value === undefined ? null : resolveTheme(value);
  } catch {
    return null;
  }
}
