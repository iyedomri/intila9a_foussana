"use client";

import {
  Bell,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  Megaphone,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import type { ReactNode } from "react";
import { useCallback, useMemo, useState } from "react";

import { TeacherPostForm } from "@/features/posts/teacher-post-form";
import { useI18n } from "@/lib/i18n/client";
import { formatDateTime, formatFileSize } from "@/lib/i18n/format";
import type { Translate } from "@/lib/i18n/client";

export interface SerializedTeacherPost {
  readonly id: string;
  readonly authorName: string;
  readonly authorRole: string;
  readonly subject: string;
  readonly grade: number;
  readonly title: string;
  readonly description: string;
  readonly type: string;
  readonly audience?: string;
  readonly publicationType?: "PDF" | "PUBLICATION";
  readonly hasFile?: boolean;
  readonly fileName?: string;
  readonly fileSize?: number;
  readonly createdAt: string;
}

function postTypeBadge(type: string, t: Translate): { label: string; color: string } {
  switch (type) {
    case "ANNOUNCEMENT":
      return {
        label: t("postTypes.ANNOUNCEMENT_LONG"),
        color: "bg-[var(--state-warn-100)] text-[var(--state-warn-900)] border-[var(--state-warn-300)]",
      };
    case "EXAM":
      return {
        label: t("postTypes.EXAM_LONG"),
        color: "bg-[var(--state-danger-100)] text-[var(--state-danger-900)] border-[var(--state-danger-300)]",
      };
    case "LESSON_NOTE":
      return {
        label: t("postTypes.LESSON_NOTE"),
        color: "bg-sky-100 text-sky-900 border-sky-300",
      };
    case "EXERCISE":
    default:
      return {
        label: t("postTypes.EXERCISE"),
        color: "bg-[var(--state-ok-100)] text-[var(--state-ok-900)] border-[var(--state-ok-300)]",
      };
  }
}

export function TeacherSpace({
  initialPosts = [],
  currentUserName,
  isDirector = false,
  sessionToken,
}: Readonly<{
  initialPosts?: readonly SerializedTeacherPost[];
  currentUserName: string;
  isDirector?: boolean;
  sessionToken?: string;
}>): ReactNode {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState<"announcements" | "publish">(
    "announcements",
  );
  const [posts, setPosts] = useState<readonly SerializedTeacherPost[]>(initialPosts);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("ALL");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchPosts = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const url = sessionToken
        ? `/api/v1/posts?auth=${encodeURIComponent(sessionToken)}`
        : "/api/v1/posts";
      const response = await fetch(url, { cache: "no-store" });
      if (response.ok) {
        const body = (await response.json()) as {
          data?: { posts?: readonly SerializedTeacherPost[] };
        };
        const allPosts = body.data?.posts ?? [];
        // Filter for announcements intended for teachers:
        // - Explicitly audience === "TEACHERS"
        // - Or Director announcements broadcast school-wide
        const teacherPosts = allPosts.filter(
          (p) =>
            p.audience === "TEACHERS" ||
            (p.authorRole === "DIRECTOR" &&
              (p.audience === "ALL" || p.type === "ANNOUNCEMENT")),
        );
        setPosts(teacherPosts);
      }
    } catch {
      // Keep existing posts if fetch fails
    } finally {
      setIsLoading(false);
    }
  }, [sessionToken]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (filterType !== "ALL" && post.type !== filterType) {
        return false;
      }
      if (searchQuery.trim().length > 0) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = post.title.toLowerCase().includes(query);
        const matchesDesc = post.description.toLowerCase().includes(query);
        const matchesSubject = post.subject.toLowerCase().includes(query);
        const matchesAuthor = post.authorName.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc && !matchesSubject && !matchesAuthor) {
          return false;
        }
      }
      return true;
    });
  }, [posts, filterType, searchQuery]);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-sky-500)] bg-gradient-to-br from-[var(--sky-250)] via-[var(--sky-100)] to-[var(--surface)] p-6 sm:p-8 shadow-[0_12px_32px_var(--shadow-brand)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-sky-850)] bg-[var(--surface-soft)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--text-sky-650)]">
              <ShieldCheck aria-hidden="true" size={14} />
              {t("common.schoolName")}
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)] sm:text-3xl">
              {t("spaces.teacherFull")}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--muted)]">
              {t("teacher.bannerDescription")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === "announcements"
                  ? "bg-[var(--brand)] text-[var(--on-brand)] shadow-md shadow-[var(--brand)]/20"
                  : "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--line-soft)]"
              }`}
              onClick={() => setActiveTab("announcements")}
              type="button"
            >
              <Megaphone aria-hidden="true" size={16} />
              {t("teacher.announcementsTab")}
              <span className="ms-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-black">
                {posts.length}
              </span>
            </button>
            <button
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === "publish"
                  ? "bg-[var(--brand)] text-[var(--on-brand)] shadow-md shadow-[var(--brand)]/20"
                  : "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--line-soft)]"
              }`}
              onClick={() => setActiveTab("publish")}
              type="button"
            >
              <PlusCircle aria-hidden="true" size={16} />
              {t("teacher.publishTab")}
            </button>
          </div>
        </div>
      </section>

      {/* Success Notification */}
      {successMessage ? (
        <div className="flex items-center justify-between rounded-2xl border border-[var(--state-ok-200)] bg-[var(--state-ok-050)] px-5 py-4 text-[var(--state-ok-900)] shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 aria-hidden="true" className="text-[var(--state-ok-600)]" size={20} />
            <p className="text-sm font-semibold">{successMessage}</p>
          </div>
          <button
            className="text-xs font-bold text-[var(--state-ok-700)] underline hover:text-[var(--state-ok-900)]"
            onClick={() => setSuccessMessage(null)}
            type="button"
          >
            {t("common.close")}
          </button>
        </div>
      ) : null}

      {/* Tab 1: Avis & Réunions de la Direction */}
      {activeTab === "announcements" ? (
        <section className="space-y-6">
          {/* Header & Controls */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-2xl bg-[var(--sky-500)] text-[var(--text-sky-450)]">
                <Bell aria-hidden="true" size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--ink)]">
                  {t("teacher.listTitle")}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {t("teacher.listDescription")}
                </p>
              </div>
            </div>

            <button
              className="inline-flex items-center gap-2 self-start rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink)] shadow-sm transition hover:bg-[var(--sky-150)]"
              disabled={isLoading}
              onClick={() => fetchPosts()}
              type="button"
            >
              <RefreshCw
                aria-hidden="true"
                className={isLoading ? "animate-spin text-[var(--brand)]" : ""}
                size={14}
              />
              {isLoading ? t("teacher.refreshing") : t("teacher.refresh")}
            </button>
          </div>

          {/* Filter Bar */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search
                aria-hidden="true"
                className="absolute start-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                size={16}
              />
              <input
                className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] py-2.5 ps-10 pe-4 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("teacher.searchPlaceholder")}
                type="text"
                value={searchQuery}
              />
            </div>

            <div>
              <select
                aria-label={t("teacher.filterLabel")}
                className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] py-2.5 px-4 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                onChange={(e) => setFilterType(e.target.value)}
                value={filterType}
              >
                <option value="ALL">{t("teacher.filterAll")}</option>
                <option value="ANNOUNCEMENT">{t("teacher.filterAnnouncements")}</option>
                <option value="LESSON_NOTE">{t("teacher.filterNotes")}</option>
                <option value="EXAM">{t("teacher.filterExams")}</option>
              </select>
            </div>
          </div>

          {/* Announcements List */}
          {filteredPosts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-sky-650)] bg-[var(--sky-050)] p-10 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[var(--sky-450)] text-[var(--text-sky-650)]">
                <Calendar aria-hidden="true" size={24} />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--ink)]">
                {t("teacher.emptyTitle")}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[var(--muted)]">
                {searchQuery || filterType !== "ALL"
                  ? t("teacher.emptyFiltered")
                  : t("teacher.emptyDefault")}
              </p>
              {searchQuery || filterType !== "ALL" ? (
                <button
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--brand)] hover:bg-[var(--line-soft)]"
                  onClick={() => {
                    setSearchQuery("");
                    setFilterType("ALL");
                  }}
                  type="button"
                >
                  {t("common.resetFilters")}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="grid gap-5">
              {filteredPosts.map((post) => {
                const badge = postTypeBadge(post.type, t);
                const isDirectorPost =
                  post.authorRole === "DIRECTOR" ||
                  post.authorName.toLowerCase().includes("direct");

                return (
                  <article
                    className="overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[0_4px_20px_var(--shadow-brand)] transition hover:border-[var(--border-sky-800)] sm:p-7"
                    key={post.id}
                  >
                    {/* Top Meta Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)]/60 pb-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${badge.color}`}
                        >
                          {badge.label}
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-sky-450)] bg-[var(--navy-100)] px-2.5 py-0.5 text-xs font-bold text-[var(--navy-700)]">
                          {post.publicationType === "PDF" && post.hasFile
                            ? `📄 ${t("publicationMode.pdfBadge")}`
                            : `📝 ${t("publicationMode.publicationBadge")}`}
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-900">
                          {t("teacher.teachersOnly")}
                        </span>

                        {isDirectorPost ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-sky-750)] bg-[var(--sky-250)] px-2.5 py-0.5 text-xs font-extrabold text-[var(--text-sky-900)]">
                            <ShieldCheck aria-hidden="true" size={13} />
                            {t("teacher.directorSignature")}
                          </span>
                        ) : null}
                      </div>

                      <span className="text-xs font-medium text-[var(--muted)]">
                        {formatDateTime(post.createdAt, locale)}
                      </span>
                    </div>

                    {/* Post Content */}
                    <div className="pt-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-lg font-extrabold tracking-tight text-[var(--ink)] sm:text-xl">
                          {post.title}
                        </h3>
                      </div>

                      <p className="mt-1 text-xs font-semibold text-[var(--text-sky-700)]">
                        {t("common.category")} : {post.subject} ·{" "}
                        {post.grade === 0 ? t("common.schoolWide") : t("common.gradeShort", { grade: post.grade })}
                      </p>

                      <div className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[var(--text-sky-550)]">
                        {post.description}
                      </div>

                      {/* Downloadable PDF Attachment */}
                      {post.hasFile && post.fileName ? (
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-sky-550)] bg-gradient-to-r from-[var(--sky-250)] to-[var(--sky-300)] p-4 text-xs">
                          <div className="flex items-center gap-3">
                            <div className="grid size-9 place-items-center rounded-xl bg-[var(--surface)] text-[var(--text-sky-800)] shadow-sm">
                              <FileText aria-hidden="true" size={18} />
                            </div>
                            <div>
                              <p className="font-extrabold text-[var(--text-sky-800)]">
                                {post.fileName}
                              </p>
                              {post.fileSize ? (
                                <p className="text-[11px] text-[var(--muted)]">
                                  {t("teacher.attachmentOfficial", { size: formatFileSize(post.fileSize, locale) })}
                                </p>
                              ) : null}
                            </div>
                          </div>

                          <a
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2 font-bold text-[var(--on-brand)] shadow-sm transition hover:bg-[var(--text-sky-850)]"
                            download={post.fileName}
                            href={`/api/v1/posts/${post.id}/file`}
                          >
                            <Download aria-hidden="true" size={14} />
                            {t("teacher.downloadAttachment")}
                          </a>
                        </div>
                      ) : null}

                      {/* Author Signature */}
                      <div className="mt-5 flex items-center justify-between border-t border-[var(--line)]/50 pt-3 text-xs text-[var(--muted)]">
                        <span className="flex items-center gap-1.5">
                          <UserCheck aria-hidden="true" size={14} className="text-[var(--text-sky-450)]" />
                          {t("common.signedBy")} <strong className="text-[var(--ink)]">{post.authorName}</strong>
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* Tab 2: Publier un document / publication */}
      {activeTab === "publish" ? (
        <section className="space-y-6">
          <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 shadow-[0_8px_25px_var(--shadow-brand)]">
            <div className="mb-6 border-b border-[var(--line)] pb-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-sky-450)]">
                {t("teacher.publishEyebrow")}
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[var(--ink)]">
                {t("teacher.publishHeading")}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {t("teacher.publishDescription")}
              </p>
            </div>

            <TeacherPostForm
              allowSchoolWide={isDirector}
              defaultAuthorName={currentUserName}
              onPostCreated={() => {
                setSuccessMessage(t("teacher.successMessage"));
                fetchPosts();
                setActiveTab("announcements");
              }}
              sessionToken={sessionToken}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
