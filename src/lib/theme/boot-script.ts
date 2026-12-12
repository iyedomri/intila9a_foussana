import type { Theme } from "@/lib/theme/config";

/**
 * Inline bootstrap that runs before the first paint. It only touches the root
 * element and never blocks rendering; failures are swallowed so a restricted
 * environment (no storage, no matchMedia) can never break the page.
 *
 * The server already renders `data-theme` from the cookie on every request.
 * This script covers the first visit (cookie absent, operating system decides)
 * and keeps the choice in localStorage as a cheap belt-and-braces fallback.
 */
export const THEME_BOOT_SCRIPT = `
(function () {
  try {
    var root = document.documentElement;
    var stored = null;
    try { stored = window.localStorage.getItem("intila9a_theme"); } catch (e) {}
    var current = root.getAttribute("data-theme");
    var choice = current || stored;
    if (choice === "dark" || choice === "light") {
      root.setAttribute("data-theme", choice);
      root.style.colorScheme = choice;
      return;
    }
    var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    if (media && media.matches) {
      root.setAttribute("data-theme", "dark");
      root.style.colorScheme = "dark";
    }
  } catch (e) {}
})();
`.trim();

export function themeBootScript(): string {
  return THEME_BOOT_SCRIPT;
}

/** Type-only guard so the script file stays import-cycle free. */
export type { Theme };
