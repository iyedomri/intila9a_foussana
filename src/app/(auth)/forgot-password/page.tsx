import type { ReactNode } from "react";

import { ForgotPasswordForm } from "@/features/auth/components/password-help-forms";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { createTranslator } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/server";

export const metadata = { title: "Mot de passe oublié" };

export default async function ForgotPasswordPage(): Promise<ReactNode> {
  const locale = await getRequestLocale();
  const { t } = createTranslator(locale);

  return (
    <main className="mx-auto grid min-h-screen max-w-xl place-items-center px-5 py-10">
      <div className="w-full">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-[var(--brand)]">{t("common.brand")}</p>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
