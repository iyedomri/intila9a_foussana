import { ArrowLeft, ChevronRight, Download, FileText, LockKeyhole, Megaphone, NotebookTabs } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { createTranslator } from "@/lib/i18n/messages";
import { formatFileSize } from "@/lib/i18n/format";
import { getRequestLocale } from "@/lib/i18n/server";
import { listPostsByGrade } from "@/server/posts/post-service";
import { resolvePublicationType, type DemoPostType } from "@/server/posts/demo-post-store";

export type ReadOnlyAudience = "Élève" | "Parent";

const grades = [1, 2, 3, 4, 5, 6] as const;

type GradeLevel = (typeof grades)[number];

interface PreviewPost {
  readonly id?: string;
  readonly subject: string;
  readonly title: string;
  readonly type: DemoPostType;
  readonly publicationType: "PDF" | "PUBLICATION";
  readonly authorName?: string;
  readonly description?: string;
  readonly isSchoolWide?: boolean;
  readonly file?: {
    readonly fileName: string;
    readonly size: number;
    readonly downloadUrl: string;
  };
}

const gradePreviewPosts: Record<GradeLevel, readonly PreviewPost[]> = {
  1: [],
  2: [],
  3: [],
  4: [],
  5: [],
  6: [],
};

export function isGradeLevel(value: string): value is `${GradeLevel}` {
  return grades.some((grade) => String(grade) === value);
}

function postTypeLabel(type: DemoPostType, t: ReturnType<typeof createTranslator>["t"]): string {
  const labels: Record<DemoPostType, string> = {
    EXERCISE: t("postTypes.EXERCISE"),
    EXAM: t("postTypes.EXAM"),
    LESSON_NOTE: t("postTypes.LESSON_NOTE"),
    ANNOUNCEMENT: t("postTypes.ANNOUNCEMENT"),
  };

  return labels[type] ?? t("postTypes.LESSON_NOTE");
}

export async function ReadOnlyGradePicker({ audience }: Readonly<{ audience: ReadOnlyAudience }>): Promise<ReactNode> {
  const locale = await getRequestLocale();
  const { t } = createTranslator(locale);
  const prefix = audience === "Élève" ? "student-space" : "parent-space";
  const audienceLabel = audience === "Élève" ? t("spaces.student") : t("spaces.parent");

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-8 sm:px-8 lg:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand)] underline-offset-4 hover:underline" href="/">
          <ArrowLeft aria-hidden="true" className="rtl:rotate-180" size={18} />
          {t("common.backToSpaces")}
        </Link>
        <LanguageSwitcher />
      </div>

      <section className="mt-8 rounded-[2rem] border border-[#cde6ee] bg-gradient-to-br from-[#edf9fc] to-white p-6 shadow-[0_18px_45px_rgba(31,68,100,0.08)] sm:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.15em] text-[#39758a]">{audienceLabel}</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.035em] text-[var(--ink)]">{t("studentParent.chooseLevel")}</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--muted)]">
          {t("studentParent.chooseLevelDescription")}
        </p>
      </section>

      <section aria-label={t("studentParent.chooseLevel")} className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {grades.map((grade) => (
          <Link
            className="group flex min-h-36 items-center justify-between rounded-3xl border border-[var(--line)] bg-white p-6 shadow-[0_10px_30px_rgba(31,68,100,0.06)] transition hover:-translate-y-0.5 hover:border-[#8dc6d5] hover:shadow-[0_16px_36px_rgba(31,68,100,0.12)]"
            href={`/${prefix}/grade/${grade}`}
            key={grade}
          >
            <span>
              <span className="grid size-11 place-items-center rounded-2xl bg-[#e8f5f8] text-lg font-extrabold text-[var(--brand)]">{grade}</span>
              <span className="mt-3 block text-lg font-extrabold text-[var(--ink)]">{t("common.gradePickerTitle", { grade })}</span>
              <span className="mt-1 block text-sm text-[var(--muted)]">{t("common.gradePickerSubtitle")}</span>
            </span>
            <ChevronRight aria-hidden="true" className="text-[var(--brand)] transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" size={22} />
          </Link>
        ))}
      </section>
    </main>
  );
}

export async function ReadOnlyGradeFeed({
  audience,
  gradeValue,
}: Readonly<{ audience: ReadOnlyAudience; gradeValue: string }>): Promise<ReactNode> {
  if (!isGradeLevel(gradeValue)) {
    notFound();
  }

  const locale = await getRequestLocale();
  const { t } = createTranslator(locale);

  const grade = Number(gradeValue) as GradeLevel;
  const targetAudience = audience === "Élève" ? "STUDENTS" : "PARENTS";
  const rawPosts = await listPostsByGrade(grade, targetAudience);
  const localPosts: readonly PreviewPost[] = rawPosts.map((post) => ({
    id: post.id,
    subject: post.subject,
    title: post.title,
    type: post.type,
    publicationType: resolvePublicationType(post.publicationType, Boolean(post.file)),
    authorName: post.authorName,
    description: post.description,
    isSchoolWide: post.grade === 0,
    file: post.file
      ? {
          fileName: post.file.fileName,
          size: post.file.size,
          downloadUrl: `/api/v1/posts/${post.id}/file`,
        }
      : undefined,
  }));
  const posts = [...localPosts, ...gradePreviewPosts[grade]];
  const prefix = audience === "Élève" ? "student-space" : "parent-space";
  const audienceLabel = audience === "Élève" ? t("spaces.student") : t("spaces.parent");

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-8 sm:px-8 lg:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand)] underline-offset-4 hover:underline" href={`/${prefix}`}>
          <ArrowLeft aria-hidden="true" className="rtl:rotate-180" size={18} />
          {t("studentParent.backToLevels")}
        </Link>
        <LanguageSwitcher />
      </div>

      <section className="mt-8 flex flex-col gap-5 rounded-[2rem] border border-[#cde6ee] bg-gradient-to-br from-[#edf9fc] to-white p-6 shadow-[0_18px_45px_rgba(31,68,100,0.08)] sm:flex-row sm:items-start sm:justify-between sm:p-10">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.15em] text-[#39758a]">{audienceLabel} · {t("common.gradePickerTitle", { grade })}</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.035em] text-[var(--ink)]">{t("studentParent.feedTitle")}</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--muted)]">{t("studentParent.feedDescription")}</p>
        </div>
        <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-[var(--brand)] shadow-sm"><NotebookTabs aria-hidden="true" size={26} /></div>
      </section>

      <div className="mt-8 grid gap-4">
        {posts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#bdcad8] bg-white p-12 text-center shadow-sm">
            <NotebookTabs aria-hidden="true" className="mx-auto text-[var(--muted)]" size={40} />
            <h2 className="mt-4 text-lg font-bold text-[var(--ink)]">{t("studentParent.emptyTitle")}</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              {t("studentParent.emptyDescription")}
            </p>
          </div>
        ) : (
          posts.map((post, index) => {
            const isPdf = post.publicationType === "PDF";
            return (
              <article className="rounded-3xl border border-[var(--line)] bg-white p-6 shadow-[0_10px_30px_rgba(31,68,100,0.06)] sm:p-7" key={`${post.title}-${index}`}>
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex gap-4">
                    <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#e8f5f8] text-[var(--brand)]">
                      {isPdf ? <FileText aria-hidden="true" size={22} /> : <Megaphone aria-hidden="true" size={22} />}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {post.isSchoolWide ? (
                          <span className="rounded-full bg-[#fdf3e7] px-3 py-1 text-xs font-bold text-[#b45309]">
                            {t("common.schoolWide")}
                          </span>
                        ) : null}
                        <span className="rounded-full bg-[#e8f5f8] px-3 py-1 text-xs font-bold text-[#176e91]">{postTypeLabel(post.type, t)}</span>
                        <span className="rounded-full border border-[#c9dcea] bg-[#eef4fb] px-3 py-1 text-xs font-bold text-[#1d4c78]">
                          {isPdf ? `📄 ${t("publicationMode.pdfBadge")}` : `📝 ${t("publicationMode.publicationBadge")}`}
                        </span>
                        <span className="text-sm font-semibold text-[var(--muted)]">{post.subject}</span>
                      </div>
                      <h2 className="mt-3 text-lg font-extrabold text-[var(--ink)]">{post.title}</h2>
                      {post.description ? <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[var(--muted)]">{post.description}</p> : null}
                      {post.file ? (
                        <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-[#b2dde7] bg-[#f0f8fa] px-3 py-1.5 text-xs font-semibold text-[#176281]">
                          <FileText aria-hidden="true" size={15} />
                          <span className="font-bold">{post.file.fileName}</span>
                          <span className="text-[#5b879c]">({formatFileSize(post.file.size, locale)})</span>
                        </div>
                      ) : null}
                      {post.authorName ? (
                        <p className="mt-2 text-sm text-[var(--muted)]">{post.authorName}</p>
                      ) : null}
                    </div>
                  </div>
                  {post.file ? (
                    <a
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-strong)]"
                      download={post.file.fileName}
                      href={post.file.downloadUrl}
                    >
                      <Download aria-hidden="true" size={17} />
                      {t("studentParent.downloadPdf")}
                    </a>
                  ) : null}
                </div>
              </article>
            );
          })
        )}
      </div>

      <aside className="mt-8 rounded-3xl bg-[var(--ink)] p-6 text-white">
        <div className="flex gap-4"><LockKeyhole aria-hidden="true" className="mt-0.5 shrink-0 text-[#8ed4e5]" size={23} /><div><h2 className="text-lg font-bold">{t("studentParent.readOnlyTitle")}</h2><p className="mt-2 text-sm leading-6 text-[#c6d5e2]">{t("studentParent.readOnlyDescription")}</p></div></div>
      </aside>
    </main>
  );
}
