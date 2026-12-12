"use client";

import { LogOut } from "lucide-react";
import { type ReactNode, useState } from "react";

import { useI18n } from "@/lib/i18n/client";

interface CsrfResponse {
  readonly data?: { readonly token?: string };
}

async function getCsrfToken(): Promise<string> {
  const response = await fetch("/api/v1/auth/csrf", {
    credentials: "same-origin",
    cache: "no-store",
  });
  const payload = (await response.json()) as CsrfResponse;

  if (!response.ok || !payload.data?.token) {
    throw new Error("CSRF_BOOTSTRAP_FAILED");
  }

  return payload.data.token;
}

export function LogoutButton(): ReactNode {
  const { t } = useI18n();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function logout(): Promise<void> {
    setIsLoggingOut(true);

    try {
      const csrfToken = await getCsrfToken();
      await fetch("/api/v1/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "X-CSRF-Token": csrfToken },
      });
    } finally {
      window.location.assign("/");
    }
  }

  return (
    <button
      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border-card)] bg-[var(--surface)] px-4 text-sm font-bold text-[var(--ink)] transition hover:border-[var(--border-ink-300)] disabled:cursor-not-allowed disabled:opacity-60"
      disabled={isLoggingOut}
      onClick={() => void logout()}
      type="button"
    >
      <LogOut aria-hidden="true" size={17} />
      {isLoggingOut ? t("logout.pending") : t("logout.label")}
    </button>
  );
}
