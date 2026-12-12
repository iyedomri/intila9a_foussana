"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";

import { useI18n } from "@/lib/i18n/client";
import {
  resolveTheme,
  THEME_COOKIE_NAME,
  type ResolvedTheme,
  type Theme,
} from "@/lib/theme/config";

const OPTIONS: readonly Theme[] = ["light", "system", "dark"];

const STORAGE_KEY = "intila9a_theme";

function readStoredTheme(): Theme | null {
  if (typeof window === "undefined") {
    return null;
  }

  let choice: Theme | null = null;
  try {
    choice = resolveTheme(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    choice = null;
  }

  const attribute = document.documentElement.getAttribute("data-theme");
  if (attribute === "dark" || attribute === "light") {
    return attribute;
  }

  return choice;
}

function systemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || !window.matchMedia) {
    return "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * Sun / Auto / Moon control. The cookie is written by the server endpoint so
 * the choice survives reloads and is present in the first painted byte of the
 * next visit; localStorage and the DOM attribute are updated immediately so the
 * interface responds without waiting for the network.
 */
export function ThemeSwitcher({
  tone = "light",
  className,
}: Readonly<{ tone?: "light" | "dark" | "plain"; className?: string }>): ReactNode {
  const { t } = useI18n();
  const [theme, setTheme] = useState<Theme>("system");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTheme(readStoredTheme() ?? "system");
    setMounted(true);
  }, []);

  const apply = useCallback((next: Theme) => {
    setTheme(next);

    const root = document.documentElement;
    const resolved: ResolvedTheme = next === "system" ? systemTheme() : next;
    root.setAttribute("data-theme", resolved);
    root.style.colorScheme = resolved;

    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be disabled; the cookie below is the durable record.
    }

    const oneYear = 60 * 60 * 24 * 365;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${THEME_COOKIE_NAME}=${next}; Max-Age=${oneYear}; Path=/; SameSite=Lax${secure}`;
  }, []);

  const containerTone = {
    light: "border border-[var(--border-card)] bg-[var(--surface)]",
    dark: "border border-white/25 bg-white/10",
    plain: "border border-[var(--border-card)] bg-[var(--surface)]",
  }[tone];

  const inactiveTone = {
    light: "text-[var(--muted)] hover:bg-[var(--line-soft)] hover:text-[var(--ink)]",
    dark: "text-[var(--text-accent-200)] hover:bg-white/10 hover:text-white",
    plain: "text-[var(--muted)] hover:bg-[var(--line-soft)] hover:text-[var(--ink)]",
  }[tone];

  const labels: Record<Theme, string> = {
    light: t("theme.light"),
    system: t("theme.system"),
    dark: t("theme.dark"),
  };

  return (
    <div
      aria-label={t("theme.label")}
      className={`inline-flex items-center gap-1 rounded-xl p-1 ${containerTone} ${className ?? ""}`}
      role="group"
    >
      {OPTIONS.map((option) => {
        const active = mounted && option === theme;
        const Icon = option === "light" ? Sun : option === "dark" ? Moon : Monitor;

        return (
          <button
            aria-label={labels[option]}
            aria-pressed={active}
            className={`grid min-h-8 min-w-8 place-items-center rounded-lg px-1.5 transition ${
              active ? "bg-[var(--brand)] text-[var(--on-brand)] shadow-sm" : inactiveTone
            }`}
            key={option}
            onClick={() => apply(option)}
            title={labels[option]}
            type="button"
          >
            <Icon aria-hidden="true" size={15} strokeWidth={2.4} />
            <span className="sr-only">{labels[option]}</span>
          </button>
        );
      })}
    </div>
  );
}
