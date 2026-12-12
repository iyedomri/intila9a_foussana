import { describe, expect, it } from "vitest";

import {
  DEFAULT_LOCALE,
  LOCALES,
  directionFor,
  htmlLangFor,
  isLocale,
  resolveLocale,
} from "../../src/lib/i18n/config";
import { formatDate, formatDateTime, formatFileSize, formatTime } from "../../src/lib/i18n/format";
import { catalogs, createTranslator, interpolate, messagesFor } from "../../src/lib/i18n/messages";

function leafKeys(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") return [prefix];
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, child]) =>
    leafKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("locale configuration", () => {
  it("supports exactly French and Arabic with French as the default", () => {
    expect([...LOCALES]).toEqual(["fr", "ar"]);
    expect(DEFAULT_LOCALE).toBe("fr");
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("ar")).toBe(true);
    expect(isLocale("en")).toBe(false);
  });

  it("resolves stored values, regional tags and junk safely", () => {
    expect(resolveLocale("ar")).toBe("ar");
    expect(resolveLocale("AR-tn")).toBe("ar");
    expect(resolveLocale("fr-FR")).toBe("fr");
    expect(resolveLocale("en-US")).toBe("fr");
    expect(resolveLocale(undefined)).toBe("fr");
    expect(resolveLocale("")).toBe("fr");
    expect(resolveLocale(null)).toBe("fr");
    expect(resolveLocale(42)).toBe("fr");
  });

  it("maps each locale to its text direction and html lang", () => {
    expect(directionFor("fr")).toBe("ltr");
    expect(directionFor("ar")).toBe("rtl");
    expect(htmlLangFor("ar")).toBe("ar-TN");
    expect(htmlLangFor("fr")).toBe("fr-TN");
  });
});

describe("message catalogs", () => {
  it("keeps Arabic and French in perfect key parity", () => {
    const frenchKeys = leafKeys(catalogs.fr).sort();
    const arabicKeys = leafKeys(catalogs.ar).sort();

    expect(arabicKeys).toEqual(frenchKeys);
    expect(frenchKeys.length).toBeGreaterThan(100);
  });

  it("has no empty or placeholder-less duplication issues", () => {
    for (const locale of LOCALES) {
      const flat = leafKeys(messagesFor(locale));
      for (const key of flat) {
        const { t } = createTranslator(locale);
        expect(t(key).length, `${locale}:${key} must not be empty`).toBeGreaterThan(0);
      }
    }
  });

  it("translates with fallback to French and returns the key when unknown", () => {
    const fr = createTranslator("fr");
    const ar = createTranslator("ar");

    expect(fr.t("home.title")).toBe("Choisissez votre espace");
    expect(ar.t("home.title")).toBe("اختر فضائك");
    expect(ar.t("does.not.exist")).toBe("does.not.exist");
    expect(ar.locale).toBe("ar");
  });

  it("interpolates named parameters and keeps unknown placeholders", () => {
    expect(interpolate("السنة {grade}", { grade: 3 })).toBe("السنة 3");
    expect(interpolate("Grade {grade} · {missing}", { grade: 2 })).toBe("Grade 2 · {missing}");
    expect(interpolate("no params")).toBe("no params");

    const { t } = createTranslator("ar");
    expect(t("common.gradeOption", { grade: 5 })).toBe("السنة 5");
    expect(t("postForm.successGrade", { grade: 4 })).toContain("4");
  });

  it("only exposes string leaves so no function ever reaches React", () => {
    for (const locale of LOCALES) {
      const { t } = createTranslator(locale);
      expect(typeof t("director.roleTitle.DIRECTOR")).toBe("string");
      expect(typeof t("director.roleSummary.TEACHER")).toBe("string");
      expect(typeof t("roles.PARENT")).toBe("string");
    }
  });
});

describe("locale-aware formatting", () => {
  it("formats file sizes in both languages", () => {
    expect(formatFileSize(512, "fr")).toBe("512 o");
    expect(formatFileSize(512, "ar")).toBe("512 بايت");
    expect(formatFileSize(2048, "fr")).toBe("2.0 Ko");
    expect(formatFileSize(2048, "ar")).toBe("2.0 ك.ب");
    expect(formatFileSize(3 * 1024 * 1024, "fr")).toBe("3.0 Mo");
    expect(formatFileSize(3 * 1024 * 1024, "ar")).toBe("3.0 م.ب");
    expect(formatFileSize(0, "fr")).toBe("0 Ko");
    expect(formatFileSize(-4, "ar")).toBe("0 ك.ب");
  });

  it("formats dates without throwing for either locale", () => {
    const iso = "2026-11-14T09:00:00.000Z";
    expect(formatDate(iso, "fr").length).toBeGreaterThan(3);
    expect(formatDate(iso, "ar").length).toBeGreaterThan(3);
    expect(formatDateTime(iso, "ar").length).toBeGreaterThan(3);
    expect(formatTime(iso, "fr")).toMatch(/:/);
    expect(formatDate("not-a-date", "fr")).toBe("not-a-date");
  });
});
