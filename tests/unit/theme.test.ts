import { describe, expect, it } from "vitest";

import {
  DEFAULT_THEME,
  THEMES,
  THEME_COOKIE_NAME,
  isTheme,
  resolveTheme,
  themeAttributeFor,
  themeCookieOptions,
} from "../../src/lib/theme/config";
import { THEME_BOOT_SCRIPT, themeBootScript } from "../../src/lib/theme/boot-script";

describe("theme configuration", () => {
  it("supports light, dark and system with system as the default", () => {
    expect([...THEMES]).toEqual(["light", "dark", "system"]);
    expect(DEFAULT_THEME).toBe("system");
    expect(THEME_COOKIE_NAME).toBe("intila9a_theme");
  });

  it("rejects anything that is not a known appearance", () => {
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("light")).toBe(true);
    expect(isTheme("system")).toBe(true);
    expect(isTheme("neon")).toBe(false);
    expect(isTheme("")).toBe(false);
    expect(isTheme(undefined)).toBe(false);
    expect(isTheme(42)).toBe(false);
  });

  it("normalises junk and tampered cookie values instead of reflecting them", () => {
    expect(resolveTheme("dark")).toBe("dark");
    expect(resolveTheme("dark\" onload=\"alert(1)")).toBe("system");
    expect(resolveTheme("constructor")).toBe("system");
    expect(resolveTheme(null)).toBe("system");
    expect(resolveTheme(undefined)).toBe("system");
  });

  it("only paints an explicit palette; system defers to the stylesheet", () => {
    expect(themeAttributeFor("dark")).toBe("dark");
    expect(themeAttributeFor("light")).toBe("light");
    expect(themeAttributeFor("system")).toBeNull();
    // A first-time visitor must not get a hard-coded palette from the server.
    expect(themeAttributeFor(null)).toBeNull();
  });

  it("writes a one-year, Lax cookie that follows the deployment scheme", () => {
    const production = themeCookieOptions(true);
    expect(production.maxAge).toBe(60 * 60 * 24 * 365);
    expect(production.path).toBe("/");
    expect(production.sameSite).toBe("lax");
    expect(production.secure).toBe(true);
    // Readable by the client so the switcher can restore state without a fetch.
    expect(production.httpOnly).toBe(false);
    expect(themeCookieOptions(false).secure).toBe(false);
  });
});

describe("theme boot script", () => {
  it("is a self-contained snippet that cannot throw", () => {
    const script = themeBootScript();
    expect(script).toBe(THEME_BOOT_SCRIPT);
    expect(script).toContain("try");
    expect(script).toContain("catch");
    // It must not reach the network or block rendering.
    expect(script).not.toContain("fetch(");
    expect(script).not.toContain("XMLHttpRequest");
  });

  it("reads the stored choice before consulting the operating system", () => {
    const script = themeBootScript();
    expect(script.indexOf("localStorage")).toBeLessThan(script.indexOf("matchMedia"));
    expect(script).toContain("prefers-color-scheme: dark");
  });
});
