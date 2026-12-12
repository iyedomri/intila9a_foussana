/**
 * Appearance (light / dark) is a device preference, like the language: it is
 * stored in a cookie so that the server renders the very first paint with the
 * right palette, and the user can flip it from any screen.
 *
 * The cookie also carries an explicit "system" value learned from the OS media
 * query. When the cookie is absent we do not guess: `null` means "no choice
 * yet" and the stylesheet follows the operating system preference.
 */

export const THEME_COOKIE_NAME = "intila9a_theme";

export const THEMES = ["light", "dark", "system"] as const;

export type Theme = (typeof THEMES)[number];

/** The two palettes that are actually painted. */
export type ResolvedTheme = "light" | "dark";

export const DEFAULT_THEME: Theme = "system";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

/** The cookie may hold styling directives, so anything unknown is ignored. */
export function resolveTheme(value: unknown): Theme {
  return isTheme(value) ? value : DEFAULT_THEME;
}

/**
 * What the server should paint when it has no reliable signal. `null` lets the
 * CSS media query decide, which is what a first-time visitor expects.
 */
export function themeAttributeFor(theme: Theme | null): ResolvedTheme | null {
  return theme === "light" || theme === "dark" ? theme : null;
}

export function themeCookieOptions(isProduction: boolean): {
  readonly httpOnly: boolean;
  readonly sameSite: "lax";
  readonly secure: boolean;
  readonly path: string;
  readonly maxAge: number;
} {
  return {
    httpOnly: false,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  };
}
