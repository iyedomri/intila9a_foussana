import { BookOpenCheck, Globe2, HeartHandshake, LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { LoginForm } from "@/features/auth/components/login-form";
import { createTranslator } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/server";

export const metadata = {
  title: "Connexion",
};

export default async function LoginPage(): Promise<ReactNode> {
  const locale = await getRequestLocale();
  const { t } = createTranslator(locale);

  return (
    <main className="mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(28rem,36rem)] lg:px-12">
      <section className="order-2 lg:order-1">
        <div className="mb-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-2xl bg-[var(--brand)] text-[var(--on-brand)] shadow-[0_10px_24px_var(--shadow-brand)]">
              <BookOpenCheck aria-hidden="true" size={25} strokeWidth={2.4} />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-[var(--ink)]">{t("common.brand")}</span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>

        <p className="text-sm font-bold uppercase tracking-[0.16em] text-[var(--text-slate-600)]">{t("login.heroEyebrow")}</p>
        <h1 className="mt-4 max-w-xl text-4xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-5xl">
          {t("login.heroTitle")}
          <span className="text-[var(--brand)]"> {t("login.heroTitleAccent")}</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-[var(--muted)]">
          {t("login.heroDescription")}
        </p>

        <dl className="mt-10 grid max-w-2xl gap-4 sm:grid-cols-3">
          <InfoItem icon={<LockKeyhole aria-hidden="true" size={20} />} label={t("login.infoProtected")} text={t("login.infoProtectedText")} />
          <InfoItem icon={<HeartHandshake aria-hidden="true" size={20} />} label={t("login.infoFamilies")} text={t("login.infoFamiliesText")} />
          <InfoItem icon={<Globe2 aria-hidden="true" size={20} />} label={t("login.infoMultilingual")} text={t("login.infoMultilingualText")} />
        </dl>
      </section>

      <section className="order-1 w-full lg:order-2">
        <LoginForm />
      </section>
    </main>
  );
}

function InfoItem({
  icon,
  label,
  text,
}: Readonly<{ icon: ReactNode; label: string; text: string }>): ReactNode {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
      <div className="text-[var(--brand)]">{icon}</div>
      <dt className="mt-3 text-sm font-bold text-[var(--ink)]">{label}</dt>
      <dd className="mt-1 text-sm leading-5 text-[var(--muted)]">{text}</dd>
    </div>
  );
}
