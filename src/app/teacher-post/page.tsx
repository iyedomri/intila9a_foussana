import { LogOut } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { LogoutButton } from "@/features/auth/components/logout-button";
import {
  TeacherSpace,
  type SerializedTeacherPost,
} from "@/features/posts/teacher-space";
import { createTranslator } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/server";
import { getCurrentSession, getDemoSession } from "@/server/auth/session-service";
import { canCreatePosts } from "@/server/authorization/policy";
import { listTeacherAnnouncements } from "@/server/posts/post-service";
import { resolvePublicationType } from "@/server/posts/demo-post-store";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Espace Enseignant — Convocations & Publications",
};

export default async function TeacherPostPage({
  searchParams,
}: {
  searchParams?: Promise<{ auth?: string }>;
}): Promise<ReactNode> {
  const sp = searchParams ? await searchParams : undefined;
  const urlToken = sp?.auth;

  const session =
    (urlToken ? getDemoSession(urlToken) : null) ??
    (await getCurrentSession("TEACHER")) ??
    (await getCurrentSession("DIRECTOR"));

  if (!session || !canCreatePosts(session.principal)) {
    redirect("/teacher-access");
  }

  const locale = await getRequestLocale();
  const { t } = createTranslator(locale);

  const roleTitle =
    session.principal.role === "DIRECTOR"
      ? t("spaces.director")
      : t("spaces.teacher");

  const rawPosts = await listTeacherAnnouncements();
  const initialPosts: readonly SerializedTeacherPost[] = rawPosts.map((post) => ({
    id: post.id,
    authorName: post.authorName,
    authorRole: post.authorRole,
    subject: post.subject,
    grade: post.grade,
    title: post.title,
    description: post.description,
    type: post.type,
    audience: post.audience,
    publicationType: resolvePublicationType(post.publicationType, Boolean(post.file)),
    hasFile: Boolean(post.file),
    fileName: post.file?.fileName,
    fileSize: post.file?.size,
    createdAt: post.createdAt.toISOString(),
  }));

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-5 py-8 sm:px-8 lg:py-12">
      <header className="mb-8 flex flex-col gap-4 border-b border-[var(--line)] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--text-slate-600)]">
            {roleTitle}
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t("teacher.connectedAs")} {session.principal.firstName} {session.principal.lastName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <LanguageSwitcher />
          <ThemeSwitcher />
          {session.principal.role === "DIRECTOR" ? (
            <Link
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border-card)] bg-[var(--surface)] px-4 text-sm font-bold text-[var(--ink)] transition hover:border-[var(--border-ink-300)]"
              href={urlToken ? `/dashboard?auth=${encodeURIComponent(urlToken)}` : "/dashboard"}
            >
              {t("teacher.dashboard")}
            </Link>
          ) : null}
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border-card)] bg-[var(--surface)] px-4 text-sm font-bold text-[var(--ink)] transition hover:border-[var(--border-ink-300)]"
            href="/"
          >
            <LogOut aria-hidden="true" size={17} />
            {t("logout.switchSpace")}
          </Link>
          <LogoutButton />
        </div>
      </header>

      <TeacherSpace
        currentUserName={`${session.principal.firstName} ${session.principal.lastName}`}
        initialPosts={initialPosts}
        isDirector={session.principal.role === "DIRECTOR"}
        sessionToken={urlToken}
      />

      <p className="mt-8 text-center text-xs leading-5 text-[var(--muted)]">
        {t("common.portalTagline")} — {t("common.schoolName")}
      </p>
    </main>
  );
}
