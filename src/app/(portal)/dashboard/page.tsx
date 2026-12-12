import { ArrowUpRight, Bell, CalendarDays, ClipboardList, PlusCircle, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { DirectorDashboard } from "@/features/dashboard/director-dashboard";
import { createTranslator } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/server";
import { getCurrentSession, getDemoSession } from "@/server/auth/session-service";
import type { UserRole } from "@/server/auth/types";

export const metadata = {
  title: "Tableau de bord - Direction",
};

export const dynamic = "force-dynamic";

const ROLE_ACTION_KEYS: Record<UserRole, readonly string[]> = {
  DIRECTOR: ["actionUsers", "actionModeration", "actionAudit"],
  TEACHER: ["actionCreate", "actionMine", "actionEvents"],
  STUDENT: ["actionFeed", "actionExams", "actionNotifications"],
  PARENT: ["actionChooseChild", "actionLearning", "actionCalendar"],
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ auth?: string }>;
}): Promise<ReactNode> {
  const sp = searchParams ? await searchParams : undefined;
  const urlToken = sp?.auth;

  const session =
    (urlToken ? getDemoSession(urlToken) : null) ??
    (await getCurrentSession("DIRECTOR")) ??
    (await getCurrentSession("TEACHER"));

  if (!session) {
    redirect("/director-access");
  }

  if (session.principal.mustChangePassword) {
    redirect("/change-password");
  }

  const locale = await getRequestLocale();
  const { t } = createTranslator(locale);

  const role = session.principal.role;
  const roleLabel = t(`roles.${role}`);
  const actions = ROLE_ACTION_KEYS[role].map((key) => t(`director.${key}`));

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-5 py-6 sm:px-8 lg:px-12 lg:py-10">
      <header className="flex flex-col gap-5 border-b border-[var(--line)] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl bg-[var(--brand)] text-[var(--on-brand)] shadow-sm">
            <ShieldCheck aria-hidden="true" size={23} />
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-tight text-[var(--ink)]">{t("common.brand")}</p>
            <p className="text-xs text-[var(--muted)]">{t("director.dashboardEyebrow")}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <LanguageSwitcher />
          <ThemeSwitcher />
          <div className="hidden text-end sm:block">
            <p className="text-sm font-bold text-[var(--ink)]">{session.principal.firstName} {session.principal.lastName}</p>
            <p className="text-xs text-[var(--muted)]">{roleLabel}</p>
          </div>
          {role === "TEACHER" || role === "DIRECTOR" ? (
            <Link
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-bold text-[var(--on-brand)] shadow-sm transition hover:bg-[var(--brand-strong)]"
              href={urlToken ? `/teacher-post?auth=${encodeURIComponent(urlToken)}` : "/teacher-post"}
            >
              <PlusCircle aria-hidden="true" size={17} />
              {t("director.publishForClass")}
            </Link>
          ) : null}
          <LogoutButton />
        </div>
      </header>

      <section className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--text-slate-600)]">{roleLabel}</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-[var(--ink)] sm:text-4xl">{t(`director.roleTitle.${role}`)}</h1>
            <p className="mt-2 max-w-3xl text-base leading-7 text-[var(--muted)]">{t(`director.roleSummary.${role}`)}</p>
          </div>

          {role === "DIRECTOR" ? (
            <DirectorDashboard principal={session.principal} sessionToken={urlToken} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              {actions.map((action, index) => (
                <button
                  className="group rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 text-start shadow-[0_8px_30px_var(--shadow-tint)] transition hover:-translate-y-0.5 hover:border-[var(--border-hover-sky)] hover:shadow-[0_14px_34px_var(--shadow-tint)]"
                  key={action}
                  type="button"
                >
                  <div className="grid size-10 place-items-center rounded-xl bg-[var(--sky-300)] text-[var(--brand)]">
                    {index === 0 ? <ClipboardList aria-hidden="true" size={20} /> : index === 1 ? <CalendarDays aria-hidden="true" size={20} /> : <Bell aria-hidden="true" size={20} />}
                  </div>
                  <span className="mt-5 flex items-center justify-between gap-3 text-sm font-bold text-[var(--ink)]">
                    {action}
                    <ArrowUpRight aria-hidden="true" className="text-[var(--brand)]" size={18} />
                  </span>
                  <span className="mt-2 block text-sm leading-5 text-[var(--muted)]">{t("director.soon")}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="h-fit space-y-6">
          <div className="rounded-3xl bg-[var(--ink)] p-6 text-[var(--on-inverse)] shadow-[0_20px_50px_var(--shadow-ink)]">
            <UserRound aria-hidden="true" className="text-[var(--on-inverse-icon)]" size={24} />
            <h2 className="mt-4 text-xl font-bold">{t("director.sessionTitle")}</h2>
            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="text-[var(--on-inverse-muted)]">{t("director.sessionAccount")}</dt>
                <dd className="mt-1 break-all font-semibold">{session.principal.email}</dd>
              </div>
              <div>
                <dt className="text-[var(--on-inverse-muted)]">{t("director.sessionRole")}</dt>
                <dd className="mt-1 font-semibold">{roleLabel}</dd>
              </div>
              <div>
                <dt className="text-[var(--on-inverse-muted)]">{t("director.sessionExpiry")}</dt>
                <dd className="mt-1 font-semibold">
                  {session.expiresAt.toLocaleTimeString(locale === "ar" ? "ar-TN-u-nu-latn" : "fr-TN", { hour: "2-digit", minute: "2-digit" })}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--on-inverse-muted)]">{t("director.sessionIdle")}</dt>
                <dd className="mt-1 font-semibold">{t("director.sessionIdleValue")}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-[var(--border-sky-350)] bg-[var(--border-sky-200)] p-5 text-xs text-[var(--text-sky-600)] leading-relaxed">
            <p className="mb-1 text-sm font-bold text-[var(--ink)]">{t("director.moderationRulesTitle")}</p>
            {t("director.moderationRulesBody")}
          </div>
        </aside>
      </section>
    </main>
  );
}
