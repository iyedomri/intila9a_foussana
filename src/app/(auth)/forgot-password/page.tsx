import type { ReactNode } from "react";

import { ForgotPasswordForm } from "@/features/auth/components/password-help-forms";
import { createTranslator } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/server";

export const metadata = { title: "Mot de passe oublié" };

export default async function ForgotPasswordPage(): Promise<ReactNode> {
  const locale = await getRequestLocale();
  const { t } = createTranslator(locale);

  return (
    <main className="mx-auto grid min-h-screen max-w-xl place-items-center px-5 py-10">
      <div className="w-full">
        <p className="mb-5 text-center text-sm font-bold text-[var(--brand)]">{t("common.brand")}</p>
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
