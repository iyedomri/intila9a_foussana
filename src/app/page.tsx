import { BookOpenCheck, GraduationCap, ShieldCheck, UsersRound } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { createTranslator } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/server";

export const metadata = {
  title: "Choisir un espace",
};

export default async function HomePage(): Promise<ReactNode> {
  const locale = await getRequestLocale();
  const { t } = createTranslator(locale);

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl place-items-center px-5 py-10 sm:px-8">
      <section className="w-full">
        <div className="flex flex-wrap justify-end gap-2">
          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>

        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[var(--brand)] text-[var(--on-brand)] shadow-[0_14px_28px_var(--shadow-brand)]">
            <BookOpenCheck aria-hidden="true" size={29} strokeWidth={2.4} />
          </div>
          <p className="mt-7 text-sm font-bold uppercase tracking-[0.16em] text-[var(--text-slate-600)]">{t("common.brand")}</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-5xl">{t("home.title")}</h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-[var(--muted)] sm:text-lg">
            {t("home.subtitle")}
          </p>
        </div>

        <div className="mx-auto mt-10 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AccessCard
            description={t("home.studentDescription")}
            enterLabel={t("home.enter")}
            href="/student-space"
            icon={<GraduationCap aria-hidden="true" size={25} />}
            label={t("home.student")}
            tone="sky"
          />
          <AccessCard
            description={t("home.parentDescription")}
            enterLabel={t("home.enter")}
            href="/parent-space"
            icon={<UsersRound aria-hidden="true" size={25} />}
            label={t("home.parent")}
            tone="mint"
          />
          <AccessCard
            description={t("home.teacherDescription")}
            enterLabel={t("home.enter")}
            href="/teacher-access"
            icon={<BookOpenCheck aria-hidden="true" size={25} />}
            label={t("home.teacher")}
            tone="gold"
          />
          <AccessCard
            description={t("home.directorDescription")}
            enterLabel={t("home.enter")}
            href="/director-access"
            icon={<ShieldCheck aria-hidden="true" size={25} />}
            label={t("home.director")}
            tone="navy"
          />
        </div>

        <p className="mx-auto mt-8 max-w-3xl text-center text-sm leading-6 text-[var(--muted)]">
          {t("home.footer")}
        </p>
      </section>
    </main>
  );
}

function AccessCard({
  description,
  enterLabel,
  href,
  icon,
  label,
  tone,
}: Readonly<{
  description: string;
  enterLabel: string;
  href: string;
  icon: ReactNode;
  label: string;
  tone: "sky" | "mint" | "gold" | "navy";
}>): ReactNode {
  const toneClass = {
    sky: "bg-[var(--sky-400)] text-[var(--text-sky-750)] hover:border-[var(--border-hover-sky-strong)]",
    mint: "bg-[var(--mint-200)] text-[var(--text-mint-600)] hover:border-[var(--border-hover-mint)]",
    gold: "bg-[var(--gold-100)] text-[var(--text-gold-700)] hover:border-[var(--border-hover-gold)]",
    navy: "bg-[var(--navy-200)] text-[var(--navy-600)] hover:border-[var(--border-hover-navy)]",
  }[tone];

  return (
    <Link
      className={`group min-h-60 rounded-3xl border border-transparent p-6 shadow-[0_12px_35px_var(--shadow-tint)] transition hover:-translate-y-1 hover:shadow-[0_18px_45px_var(--shadow-tint)] ${toneClass}`}
      href={href}
    >
      <span className="grid size-12 place-items-center rounded-2xl bg-[var(--surface-soft)] shadow-sm">{icon}</span>
      <span className="mt-10 block text-lg font-extrabold tracking-tight">{label}</span>
      <span className="mt-3 block text-sm leading-6 text-[var(--text-slate-550)]">{description}</span>
      <span className="mt-5 inline-flex text-sm font-bold underline-offset-4 group-hover:underline">{enterLabel}</span>
    </Link>
  );
}
