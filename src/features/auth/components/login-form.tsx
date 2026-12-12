"use client";

import { ArrowRight, Eye, EyeOff, LoaderCircle, ShieldCheck } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";

import { useI18n } from "@/lib/i18n/client";

interface CsrfResponse {
  readonly data?: {
    readonly token?: string;
  };
}

interface LoginResponse {
  readonly data?: {
    readonly user?: unknown;
    readonly token?: string;
  };
  readonly error?: {
    readonly message?: string;
  };
}

async function requestCsrfToken(): Promise<string> {
  const response = await fetch("/api/v1/auth/csrf", {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
  });
  const body = (await response.json()) as CsrfResponse;

  if (!response.ok || !body.data?.token) {
    throw new Error("CSRF_BOOTSTRAP_FAILED");
  }

  return body.data.token;
}

export function LoginForm(): ReactNode {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      let csrfToken = "";
      try {
        csrfToken = await requestCsrfToken();
      } catch {
        // Fallback for same-origin
      }

      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
        },
        body: JSON.stringify({ email, password }),
      });
      const body = (await response.json()) as LoginResponse;

      if (!response.ok) {
        setError(body.error?.message ?? t("login.errorInvalid"));
        return;
      }

      const token = body.data?.token;
      if (token && typeof window !== "undefined") {
        try {
          sessionStorage.setItem("intila9a_session_token", token);
        } catch {
          // Ignore storage restrictions
        }
      }

      const targetPath = token
        ? `/dashboard?auth=${encodeURIComponent(token)}`
        : "/dashboard";
      window.location.assign(targetPath);
    } catch {
      setError(t("login.errorGeneric"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-lg">
      <form
        className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[0_20px_60px_var(--shadow-tint)] sm:p-8"
        onSubmit={handleSubmit}
      >
        <div className="mb-7 flex items-start gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--sky-350)] text-[var(--brand)]">
            <ShieldCheck aria-hidden="true" size={24} strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">{t("login.title")}</h1>
            <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
              {t("login.subtitle")}
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <label className="grid gap-2 text-sm font-semibold text-[var(--ink)]" htmlFor="email">
            {t("login.emailLabel")}
            <input
              autoComplete="email"
              className="min-h-12 rounded-xl border border-[var(--border-input)] bg-[var(--surface)] px-4 text-base font-normal outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:ring-4 focus:ring-[var(--border-sky-600)]"
              id="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("login.emailPlaceholder")}
              required
              type="text"
              value={email}
            />
          </label>

          <label className="grid gap-2 text-sm font-semibold text-[var(--ink)]" htmlFor="password">
            {t("login.password")}
            <span className="relative">
              <input
                autoComplete="current-password"
                className="min-h-12 w-full rounded-xl border border-[var(--border-input)] bg-[var(--surface)] px-4 pe-12 text-base font-normal outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:ring-4 focus:ring-[var(--border-sky-600)]"
                id="password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? t("access.hidePassword") : t("access.showPassword")}
                className="absolute inset-y-0 end-0 grid w-12 place-items-center rounded-e-xl text-[var(--muted)] hover:text-[var(--brand)]"
                onClick={() => setShowPassword((current) => !current)}
                type="button"
              >
                {showPassword ? <EyeOff aria-hidden="true" size={19} /> : <Eye aria-hidden="true" size={19} />}
              </button>
            </span>
          </label>
        </div>

        {error ? (
          <p aria-live="polite" className="mt-5 rounded-xl bg-[var(--alert-100)] px-4 py-3 text-sm font-medium text-[var(--danger)]" role="alert">
            {error}
          </p>
        ) : null}

        <button
          className="mt-7 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-5 text-sm font-bold text-[var(--on-brand)] shadow-sm transition hover:bg-[var(--brand-strong)] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? <LoaderCircle aria-hidden="true" className="animate-spin" size={18} /> : null}
          {isSubmitting ? t("login.submitting") : t("login.submit")}
          {!isSubmitting ? <ArrowRight aria-hidden="true" className="rtl:rotate-180" size={18} /> : null}
        </button>

        <a className="mt-5 block text-center text-sm font-semibold text-[var(--brand)] underline-offset-4 hover:underline" href="/forgot-password">
          {t("login.forgot")}
        </a>
      </form>
    </div>
  );
}
