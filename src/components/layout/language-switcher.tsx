"use client";

import { Languages } from "lucide-react";
import type { ReactNode } from "react";

import { LOCALE_LABELS, type Locale } from "@/lib/i18n/config";
import { useI18n, useLocaleSwitcher } from "@/lib/i18n/client";

const OPTIONS: readonly Locale[] = ["fr", "ar"];

/**
 * Compact FR / ع switch. The selected language is the one currently rendered, so
 * `aria-pressed` exposes it to assistive technology.
 */
export function LanguageSwitcher({
  tone = "light",
  className,
}: Readonly<{
  tone?: "light" | "dark" | "plain";
  className?: string;
}>): ReactNode {
  const { t } = useI18n();
  const { locale, switchLocale } = useLocaleSwitcher();

  const containerTone = {
    light: "border border-[var(--border-card)] bg-[var(--surface)]",
    dark: "border border-white/25 bg-white/10",
    plain: "",
  }[tone];

  const inactiveTone = {
    light: "text-[var(--muted)] hover:bg-[var(--line-soft)] hover:text-[var(--ink)]",
    dark: "text-[var(--text-accent-200)] hover:bg-white/10 hover:text-white",
    plain: "text-[var(--muted)] hover:bg-[var(--line-soft)] hover:text-[var(--ink)]",
  }[tone];

  return (
    <div
      aria-label={t("language.label")}
      className={`inline-flex items-center gap-1 rounded-xl p-1 ${containerTone} ${className ?? ""}`}
      role="group"
    >
      <Languages
        aria-hidden="true"
        className={tone === "dark" ? "ms-1.5 text-[var(--text-accent-300)]" : "ms-1.5 text-[var(--brand)]"}
        size={15}
      />
      {OPTIONS.map((option) => {
        const active = option === locale;
        return (
          <button
            aria-label={
              option === "ar" ? t("language.switchToArabic") : t("language.switchToFrench")
            }
            aria-pressed={active}
            className={`min-h-8 rounded-lg px-2.5 text-xs font-extrabold transition ${
              active
                ? "bg-[var(--brand)] text-[var(--on-brand)] shadow-sm"
                : inactiveTone
            }`}
            key={option}
            lang={option}
            onClick={() => {
              if (!active) {
                switchLocale(option);
              }
            }}
            type="button"
          >
            {LOCALE_LABELS[option].short}
            <span className="sr-only"> — {LOCALE_LABELS[option].native}</span>
          </button>
        );
      })}
    </div>
  );
}
