import { BookOpenCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { PasswordOnlyLogin } from "@/features/auth/components/password-only-login";
import { createTranslator } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/server";

export const metadata = {
  title: "Accès enseignant",
};

export default async function TeacherAccessPage(): Promise<ReactNode> {
  const locale = await getRequestLocale();
  const { t } = createTranslator(locale);

  return (
    <main className="mx-auto grid min-h-screen max-w-xl place-items-center px-5 py-10">
      <div className="w-full">
        <Link className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-[var(--brand)] underline-offset-4 hover:underline" href="/">
          <BookOpenCheck aria-hidden="true" size={18} />
          {t("common.backToSpaces")}
        </Link>
        <PasswordOnlyLogin role="TEACHER" />
      </div>
    </main>
  );
}
