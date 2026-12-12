"use client";

import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileCheck,
  FileText,
  Filter,
  Layers,
  Megaphone,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { TeacherPostForm } from "@/features/posts/teacher-post-form";
import { useI18n, type Translate } from "@/lib/i18n/client";
import { formatFileSize, formatLongDateTime } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";
import type { SessionPrincipal } from "@/server/auth/types";
import type { DemoPostAudience, DemoPostType } from "@/server/posts/demo-post-store";

export interface PostItem {
  readonly id: string;
  readonly authorName: string;
  readonly authorRole: "DIRECTOR" | "TEACHER" | "STUDENT" | "PARENT";
  readonly subject: string;
  readonly grade: number;
  readonly title: string;
  readonly description: string;
  readonly type: DemoPostType;
  readonly audience: DemoPostAudience;
  readonly publicationType?: "PDF" | "PUBLICATION";
  readonly hasFile: boolean;
  readonly fileName?: string;
  readonly fileSize?: number;
  readonly createdAt: string;
  readonly deletedAt?: string | null;
  readonly deletedReason?: string | null;
}

interface CsrfResponse {
  readonly data?: { readonly token?: string };
}

function audienceLabel(audience: DemoPostAudience | undefined, t: Translate): string {
  switch (audience) {
    case "TEACHERS":
      return t("audiences.TEACHERS");
    case "STUDENTS":
      return t("audiences.STUDENTS");
    case "PARENTS":
      return t("audiences.PARENTS");
    case "ALL":
    default:
      return t("audiences.ALL");
  }
}

function postTypeLabel(type: DemoPostType, t: Translate): { label: string; color: string } {
  switch (type) {
    case "ANNOUNCEMENT":
      return { label: t("postTypes.ANNOUNCEMENT"), color: "bg-[var(--state-warn-100)] text-[var(--state-warn-800)] border-[var(--state-warn-300)]" };
    case "EXAM":
      return { label: t("postTypes.EXAM"), color: "bg-[var(--state-danger-100)] text-[var(--state-danger-800)] border-[var(--state-danger-300)]" };
    case "LESSON_NOTE":
      return { label: t("postTypes.LESSON_NOTE"), color: "bg-sky-100 text-sky-800 border-sky-300" };
    case "EXERCISE":
    default:
      return { label: t("postTypes.EXERCISE"), color: "bg-[var(--state-ok-100)] text-[var(--state-ok-800)] border-[var(--state-ok-300)]" };
  }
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

const REASON_KEYS = [
  "reasonObsolete",
  "reasonWrongClass",
  "reasonDuplicate",
  "reasonInvalid",
  "reasonOther",
] as const;

export function DirectorDashboard({
  principal,
  sessionToken,
}: Readonly<{
  principal: SessionPrincipal;
  sessionToken?: string;
}>): ReactNode {
  const { t, locale } = useI18n();
  const [activeTab, setActiveTab] = useState<"moderation" | "publish">("moderation");
  const [posts, setPosts] = useState<readonly PostItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("ALL");
  const [audienceFilter, setAudienceFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [showDeleted, setShowDeleted] = useState(false);

  // Deletion modal state
  const [postToDelete, setPostToDelete] = useState<PostItem | null>(null);
  const [deleteReason, setDeleteReason] = useState<string>("reasonObsolete");
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchPosts = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      let token = sessionToken;
      if (!token && typeof window !== "undefined") {
        token =
          sessionStorage.getItem("intila9a_session_token") ??
          new URLSearchParams(window.location.search).get("auth") ??
          undefined;
      }

      const url = token
        ? `/api/v1/posts?auth=${encodeURIComponent(token)}`
        : "/api/v1/posts";

      const res = await fetch(url, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: token ? { "X-Session-Token": token } : {},
      });
      const data = await res.json();
      if (res.ok && data.data?.posts) {
        setPosts(data.data.posts);
      } else {
        setErrorMessage(t("director.errorLoad"));
      }
    } catch {
      setErrorMessage(t("director.errorConnection"));
    } finally {
      setIsLoading(false);
    }
  }, [sessionToken, t]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Statistics
  const stats = useMemo(() => {
    const total = posts.length;
    const active = posts.filter((p) => !p.deletedAt).length;
    const deleted = posts.filter((p) => Boolean(p.deletedAt)).length;
    const withPdf = posts.filter(
      (p) => !p.deletedAt && (p.publicationType === "PDF" || (p.publicationType === undefined && p.hasFile)),
    ).length;
    const schoolWide = posts.filter((p) => p.grade === 0 && !p.deletedAt).length;
    return { total, active, deleted, withPdf, schoolWide };
  }, [posts]);

  // Filtered posts
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      // Deleted filter
      if (!showDeleted && post.deletedAt) return false;
      if (showDeleted && !post.deletedAt) return false;

      // Grade filter
      if (gradeFilter !== "ALL") {
        if (post.grade !== Number(gradeFilter)) return false;
      }

      // Audience filter
      if (audienceFilter !== "ALL") {
        if (post.audience !== audienceFilter) return false;
      }

      // Type filter
      if (typeFilter !== "ALL") {
        if (post.type !== typeFilter) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = post.title.toLowerCase().includes(q);
        const matchesSubject = post.subject.toLowerCase().includes(q);
        const matchesAuthor = post.authorName.toLowerCase().includes(q);
        const matchesDescription = post.description.toLowerCase().includes(q);
        if (!matchesTitle && !matchesSubject && !matchesAuthor && !matchesDescription) {
          return false;
        }
      }

      return true;
    });
  }, [posts, showDeleted, gradeFilter, audienceFilter, typeFilter, searchQuery]);

  async function handleDeletePost(): Promise<void> {
    if (!postToDelete) return;
    setIsDeleting(true);
    setErrorMessage(null);

    try {
      const csrfToken = await requestCsrfToken();
      let token = sessionToken;
      if (!token && typeof window !== "undefined") {
        token =
          sessionStorage.getItem("intila9a_session_token") ??
          new URLSearchParams(window.location.search).get("auth") ??
          undefined;
      }

      const url = token
        ? `/api/v1/posts/${postToDelete.id}?auth=${encodeURIComponent(token)}`
        : `/api/v1/posts/${postToDelete.id}`;

      const reason = t(`director.${deleteReason}`);

      const res = await fetch(url, {
        method: "DELETE",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
          ...(token ? { "X-Session-Token": token } : {}),
        },
        body: JSON.stringify({ reason }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message ?? t("director.deleteError"));
      }

      setSuccessMessage(t("director.successDeleted", { title: postToDelete.title }));
      setPostToDelete(null);
      await fetchPosts();
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : t("director.deleteErrorGeneric"),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <section aria-label={t("director.statActive")} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-xs font-bold uppercase tracking-wider">{t("director.statActive")}</span>
            <Layers aria-hidden="true" className="text-[var(--brand)]" size={18} />
          </div>
          <p className="mt-3 text-3xl font-black text-[var(--ink)]">{stats.active}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">{t("director.statActiveHint", { count: stats.schoolWide })}</p>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-xs font-bold uppercase tracking-wider">{t("director.statPdf")}</span>
            <FileCheck aria-hidden="true" className="text-[var(--state-ok-600)]" size={18} />
          </div>
          <p className="mt-3 text-3xl font-black text-[var(--state-ok-700)]">{stats.withPdf}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">{t("director.statPdfHint")}</p>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-xs font-bold uppercase tracking-wider">{t("director.statModerated")}</span>
            <ShieldAlert aria-hidden="true" className="text-[var(--state-danger-600)]" size={18} />
          </div>
          <p className="mt-3 text-3xl font-black text-[var(--state-danger-700)]">{stats.deleted}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">{t("director.statModeratedHint")}</p>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-xs font-bold uppercase tracking-wider">{t("director.statTotal")}</span>
            <BookOpen aria-hidden="true" className="text-indigo-600" size={18} />
          </div>
          <p className="mt-3 text-3xl font-black text-indigo-700">{stats.total}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">{t("director.statTotalHint")}</p>
        </div>
      </section>

      {/* Tabs navigation */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--line)] pb-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          <button
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              activeTab === "moderation"
                ? "bg-[var(--brand)] text-[var(--on-brand)] shadow-sm"
                : "bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--line-soft)] hover:text-[var(--ink)]"
            }`}
            onClick={() => setActiveTab("moderation")}
            type="button"
          >
            <ShieldCheck aria-hidden="true" size={18} />
            {t("director.tabModeration", { count: stats.active })}
          </button>
          <button
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              activeTab === "publish"
                ? "bg-[var(--brand)] text-[var(--on-brand)] shadow-sm"
                : "bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--line-soft)] hover:text-[var(--ink)]"
            }`}
            onClick={() => setActiveTab("publish")}
            type="button"
          >
            <PlusCircle aria-hidden="true" size={18} />
            {t("director.tabPublish")}
          </button>
        </div>

        {activeTab === "moderation" ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs font-bold text-[var(--muted)] transition hover:text-[var(--ink)]"
              disabled={isLoading}
              onClick={() => fetchPosts()}
              title={t("director.refreshTitle")}
              type="button"
            >
              <RefreshCw aria-hidden="true" className={isLoading ? "animate-spin" : ""} size={14} />
              {t("director.refresh")}
            </button>
            <button
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                showDeleted
                  ? "border-[var(--state-danger-300)] bg-[var(--state-danger-050)] text-[var(--state-danger-700)]"
                  : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
              onClick={() => setShowDeleted(!showDeleted)}
              type="button"
            >
              {showDeleted ? <EyeOff aria-hidden="true" size={14} /> : <Eye aria-hidden="true" size={14} />}
              {showDeleted ? t("director.hideDeleted") : t("director.showDeleted", { count: stats.deleted })}
            </button>
          </div>
        ) : null}
      </div>

      {/* Notifications */}
      {successMessage ? (
        <div className="flex items-center justify-between rounded-2xl bg-[var(--state-ok-050)] border border-[var(--state-ok-200)] px-5 py-4 text-[var(--state-ok-800)]" role="status">
          <div className="flex items-center gap-3">
            <CheckCircle2 aria-hidden="true" className="text-[var(--state-ok-600)]" size={20} />
            <p className="text-sm font-semibold">{successMessage}</p>
          </div>
          <button
            aria-label={t("common.close")}
            className="text-[var(--state-ok-700)] hover:text-[var(--state-ok-900)]"
            onClick={() => setSuccessMessage(null)}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>
      ) : null}

      {errorMessage ? (
        <div className="flex items-center justify-between rounded-2xl bg-[var(--state-danger-050)] border border-[var(--state-danger-200)] px-5 py-4 text-[var(--state-danger-800)]" role="alert">
          <div className="flex items-center gap-3">
            <AlertTriangle aria-hidden="true" className="text-[var(--state-danger-600)]" size={20} />
            <p className="text-sm font-semibold">{errorMessage}</p>
          </div>
          <button
            aria-label={t("common.close")}
            className="text-[var(--state-danger-700)] hover:text-[var(--state-danger-900)]"
            onClick={() => setErrorMessage(null)}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>
      ) : null}

      {/* Tab: Moderation */}
      {activeTab === "moderation" ? (
        <section className="space-y-6">
          {/* Filter Bar */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Search */}
              <div className="relative">
                <Search aria-hidden="true" className="absolute start-3 top-3 text-[var(--muted)]" size={16} />
                <input
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--sky-100)] py-2 ps-9 pe-3 text-sm placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("director.searchPlaceholder")}
                  type="text"
                  value={searchQuery}
                />
              </div>

              {/* Grade Filter */}
              <div className="relative">
                <select
                  aria-label={t("director.gradeFilterLabel")}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--sky-100)] py-2 px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
                  onChange={(e) => setGradeFilter(e.target.value)}
                  value={gradeFilter}
                >
                  <option value="ALL">{t("director.allGradesFilter")}</option>
                  <option value="0">{t("common.schoolWide")}</option>
                  {[1, 2, 3, 4, 5, 6].map((g) => (
                    <option key={g} value={String(g)}>
                      {t("common.gradeShort", { grade: g })}
                    </option>
                  ))}
                </select>
              </div>

              {/* Audience Filter */}
              <div className="relative">
                <select
                  aria-label={t("director.audienceFilterLabel")}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--sky-100)] py-2 px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
                  onChange={(e) => setAudienceFilter(e.target.value)}
                  value={audienceFilter}
                >
                  <option value="ALL">{t("director.allAudiencesFilter")}</option>
                  <option value="TEACHERS">{t("audiences.TEACHERS")}</option>
                  <option value="STUDENTS">{t("audiences.STUDENTS")}</option>
                  <option value="PARENTS">{t("audiences.PARENTS")}</option>
                </select>
              </div>

              {/* Type Filter */}
              <div className="relative">
                <select
                  aria-label={t("director.typeFilterLabel")}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--sky-100)] py-2 px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
                  onChange={(e) => setTypeFilter(e.target.value)}
                  value={typeFilter}
                >
                  <option value="ALL">{t("director.allTypesFilter")}</option>
                  <option value="ANNOUNCEMENT">{t("postTypes.ANNOUNCEMENT")}</option>
                  <option value="EXERCISE">{t("postTypes.EXERCISE")}</option>
                  <option value="EXAM">{t("postTypes.EXAM")}</option>
                  <option value="LESSON_NOTE">{t("postTypes.LESSON_NOTE")}</option>
                </select>
              </div>
            </div>
          </div>

          {/* Posts Feed / List */}
          {filteredPosts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-input)] bg-[var(--surface)] p-12 text-center">
              <Filter aria-hidden="true" className="mx-auto text-[var(--muted)]" size={36} />
              <p className="mt-4 text-base font-bold text-[var(--ink)]">{t("director.emptyTitle")}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {showDeleted ? t("director.emptyDeleted") : t("director.emptyFiltered")}
              </p>
              <button
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--border-sky-150)] px-4 py-2 text-xs font-bold text-[var(--brand)] hover:bg-[var(--sky-200)]"
                onClick={() => {
                  setSearchQuery("");
                  setGradeFilter("ALL");
                  setAudienceFilter("ALL");
                  setTypeFilter("ALL");
                }}
                type="button"
              >
                {t("common.resetFilters")}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPosts.map((post) => {
                const typeStyle = postTypeLabel(post.type, t);
                const isSchoolWide = post.grade === 0;
                const isPdf = post.publicationType === "PDF" || (post.publicationType === undefined && post.hasFile);

                return (
                  <article
                    className={`rounded-3xl border p-6 shadow-sm transition hover:shadow-md ${
                      post.deletedAt
                        ? "border-[var(--state-danger-200)] bg-[var(--state-danger-050)]/40"
                        : "border-[var(--line)] bg-[var(--surface)]"
                    }`}
                    key={post.id}
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      {/* Left: Content */}
                      <div className="space-y-3">
                        {/* Tags */}
                        <div className="flex flex-wrap items-center gap-2">
                          {isSchoolWide ? (
                            <span className="rounded-full bg-[var(--state-warn-100)] px-3 py-1 text-xs font-extrabold text-[var(--state-warn-800)]">
                              {t("common.schoolWide")}
                            </span>
                          ) : (
                            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-800">
                              🎒 {t("common.gradeShort", { grade: post.grade })}
                            </span>
                          )}

                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${typeStyle.color}`}
                          >
                            {typeStyle.label}
                          </span>

                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                              isPdf
                                ? "border-[var(--border-sky-400)] bg-[var(--navy-100)] text-[var(--navy-700)]"
                                : "border-[var(--line)] bg-[var(--line-soft)] text-[var(--text-slate-550)]"
                            }`}
                          >
                            {isPdf ? `📄 ${t("publicationMode.pdfBadge")}` : `📝 ${t("publicationMode.publicationBadge")}`}
                          </span>

                          <span className="rounded-full bg-[var(--line-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-slate-550)]">
                            {audienceLabel(post.audience, t)}
                          </span>

                          <span className="text-xs font-bold text-[var(--muted)]">
                            · {post.subject}
                          </span>
                        </div>

                        {/* Title & Desc */}
                        <h3 className="text-lg font-extrabold text-[var(--ink)]">{post.title}</h3>
                        <p className="max-w-3xl text-sm leading-relaxed text-[var(--muted)] whitespace-pre-wrap">
                          {post.description}
                        </p>

                        {/* File Attachment */}
                        {post.hasFile && post.fileName ? (
                          <div className="inline-flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--border-sky-700)] bg-[var(--border-sky-100)] px-4 py-2 text-xs">
                            <FileText aria-hidden="true" className="text-[var(--brand)]" size={16} />
                            <div>
                              <span className="font-bold text-[var(--text-sky-800)]">{post.fileName}</span>
                              {post.fileSize ? (
                                <span className="ms-1 text-[var(--text-slate-600)]">({formatFileSize(post.fileSize, locale)})</span>
                              ) : null}
                            </div>
                            <a
                              className="ms-2 inline-flex items-center gap-1 font-bold text-[var(--brand)] hover:underline"
                              download={post.fileName}
                              href={`/api/v1/posts/${post.id}/file`}
                            >
                              <Download aria-hidden="true" size={13} />
                              {t("studentParent.download")}
                            </a>
                          </div>
                        ) : null}

                        {/* Meta: Author & Date */}
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--muted)] pt-1">
                          <span>
                            {t("common.by")} <strong className="text-[var(--ink)]">{post.authorName}</strong> (
                            {post.authorRole === "DIRECTOR" ? t("common.roleDirectorShort") : t("common.roleTeacherShort")})
                          </span>
                          <span>·</span>
                          <span>{formatLongDateTime(post.createdAt, locale as Locale)}</span>
                        </div>

                        {/* Deleted notice if applicable */}
                        {post.deletedAt ? (
                          <div className="rounded-xl border border-[var(--state-danger-200)] bg-[var(--state-danger-100)]/70 px-4 py-2.5 text-xs text-[var(--state-danger-900)]">
                            <span className="font-bold">{t("director.deletedNotice")}</span>{" "}
                            {post.deletedReason ?? t("director.deletedNoticeFallback")} ·{" "}
                            {formatLongDateTime(post.deletedAt, locale as Locale)}
                          </div>
                        ) : null}
                      </div>

                      {/* Right: Actions */}
                      <div className="flex shrink-0 flex-wrap items-center gap-2 pt-2 lg:pt-0">
                        {!post.deletedAt ? (
                          <button
                            className="inline-flex items-center gap-2 rounded-xl border border-[var(--state-danger-200)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--state-danger-700)] shadow-sm transition hover:bg-[var(--state-danger-050)] hover:border-[var(--state-danger-300)]"
                            onClick={() => {
                              setPostToDelete(post);
                              setDeleteReason("reasonObsolete");
                            }}
                            type="button"
                          >
                            <Trash2 aria-hidden="true" size={15} />
                            {t("director.deleteButton")}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--state-danger-200)]/60 px-3 py-1.5 text-xs font-bold text-[var(--state-danger-800)]">
                            <ShieldAlert aria-hidden="true" size={14} />
                            {t("director.archived")}
                          </span>
                        )}

                        <Link
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs font-bold text-[var(--muted)] transition hover:text-[var(--ink)]"
                          href={post.grade === 0 ? "/student-space" : `/student-space/grade/${post.grade}`}
                          target="_blank"
                        >
                          <Eye aria-hidden="true" size={14} />
                          {t("director.previewPublic")}
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* Tab: Publish Announcement / Post */}
      {activeTab === "publish" ? (
        <section className="space-y-6">
          <div className="rounded-3xl border border-[var(--line)] bg-gradient-to-br from-[var(--sky-250)] to-[var(--surface)] p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--brand)] text-[var(--on-brand)] shadow-sm">
                <Megaphone aria-hidden="true" size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[var(--ink)]">
                  {t("director.publishHeading")}
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {t("director.publishDescription")}
                </p>
              </div>
            </div>
          </div>

          <TeacherPostForm
            allowSchoolWide={true}
            defaultAuthorName={`${principal.firstName} ${principal.lastName} (${t("common.roleDirectorShort")})`}
            defaultSubject={t("common.roleDirectorShort")}
            onPostCreated={() => {
              setSuccessMessage(t("director.successPublished"));
              fetchPosts();
              setActiveTab("moderation");
            }}
            sessionToken={sessionToken}
          />
        </section>
      ) : null}

      {/* Delete / Moderation Confirmation Modal */}
      {postToDelete ? (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
        >
          <div className="w-full max-w-lg rounded-3xl bg-[var(--surface)] p-6 shadow-2xl sm:p-8">
            <div className="flex items-center gap-3 text-[var(--state-danger-700)]">
              <div className="grid size-10 place-items-center rounded-xl bg-[var(--state-danger-100)]">
                <AlertTriangle aria-hidden="true" size={22} />
              </div>
              <h3 className="text-lg font-bold">{t("director.modalTitle")}</h3>
            </div>

            <p className="mt-4 text-sm text-[var(--muted)]">
              {t("director.modalBody")}{" "}
              <strong className="text-[var(--ink)]">« {postToDelete.title} »</strong>
              {t("director.modalBodyTail")}
            </p>

            <div className="mt-5">
              <label className="block text-xs font-bold text-[var(--ink)]" htmlFor="delete-reason">
                {t("director.modalReasonLabel")}
              </label>
              <select
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--sky-100)] p-3 text-sm focus:border-[var(--state-danger-500)] focus:outline-none"
                id="delete-reason"
                onChange={(e) => setDeleteReason(e.target.value)}
                value={deleteReason}
              >
                {REASON_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {t(`director.${key}`)}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                className="rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm font-bold text-[var(--muted)] hover:bg-[var(--line-hover)]"
                disabled={isDeleting}
                onClick={() => setPostToDelete(null)}
                type="button"
              >
                {t("common.cancel")}
              </button>
              <button
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--state-danger-600)] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[var(--state-danger-700)] disabled:opacity-60"
                disabled={isDeleting}
                onClick={handleDeletePost}
                type="button"
              >
                {isDeleting ? t("director.modalDeleting") : t("director.modalConfirm")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
