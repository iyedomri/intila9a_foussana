"use client";

import {
  CheckCircle2,
  FilePenLine,
  FileText,
  LoaderCircle,
  Megaphone,
  Send,
  UploadCloud,
  X,
} from "lucide-react";
import Link from "next/link";
import { type ChangeEvent, type FormEvent, type ReactNode, useState } from "react";

import { formatFileSize } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";

export type PublicationType = "PDF" | "PUBLICATION";

interface CsrfResponse {
  readonly data?: { readonly token?: string };
}

interface CreatePostResponse {
  readonly data?: {
    readonly post?: {
      readonly grade?: number;
      readonly hasFile?: boolean;
      readonly publicationType?: PublicationType;
    };
  };
  readonly error?: {
    readonly message?: string;
  };
}

interface AttachedPdf {
  readonly fileName: string;
  readonly mimeType: string;
  readonly size: number;
  readonly dataBase64: string;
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

export function TeacherPostForm({
  defaultAuthorName = "",
  defaultSubject = "",
  defaultAudience = "ALL",
  allowSchoolWide = false,
  sessionToken,
  onPostCreated,
}: Readonly<{
  defaultAuthorName?: string;
  defaultSubject?: string;
  defaultAudience?: "ALL" | "STUDENTS" | "PARENTS" | "TEACHERS";
  allowSchoolWide?: boolean;
  sessionToken?: string;
  onPostCreated?: () => void;
}>): ReactNode {
  const { t, locale } = useI18n();
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [subject, setSubject] = useState(defaultSubject);
  const [grade, setGrade] = useState(allowSchoolWide ? "0" : "1");
  const [audience, setAudience] = useState<"ALL" | "STUDENTS" | "PARENTS" | "TEACHERS">(defaultAudience);
  const [type, setType] = useState("EXERCISE");
  const [publicationType, setPublicationType] = useState<PublicationType>("PUBLICATION");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [attachedFile, setAttachedFile] = useState<AttachedPdf | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [publishedGrade, setPublishedGrade] = useState<number | null>(null);
  const [publishedMode, setPublishedMode] = useState<PublicationType>("PUBLICATION");
  const [hasUploadedFile, setHasUploadedFile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setFileError(t("postForm.fileWrongType"));
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setFileError(t("postForm.fileTooLarge"));
      return;
    }

    setFileError(null);
    // Choosing a file is an implicit choice of the PDF document mode.
    setPublicationType("PDF");
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      if (base64) {
        setAttachedFile({
          fileName: file.name,
          mimeType: "application/pdf",
          size: file.size,
          dataBase64: base64,
        });
      }
    };
    reader.readAsDataURL(file);
  }

  function selectMode(mode: PublicationType): void {
    setPublicationType(mode);
    setError(null);
    if (mode === "PUBLICATION") {
      // A plain publication has no attachment; drop any pending upload so the
      // request never carries a file the author did not want to publish.
      setAttachedFile(null);
      setFileError(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setPublishedGrade(null);

    if (publicationType === "PDF" && !attachedFile) {
      setError(t("postForm.modePdfRequired"));
      return;
    }

    setIsSubmitting(true);

    try {
      const csrfToken = await requestCsrfToken();
      let token = sessionToken;
      if (!token && typeof window !== "undefined") {
        try {
          token =
            sessionStorage.getItem("intila9a_session_token") ??
            new URLSearchParams(window.location.search).get("auth") ??
            undefined;
        } catch {
          // Ignore storage restrictions
        }
      }

      const url = token
        ? `/api/v1/posts?auth=${encodeURIComponent(token)}`
        : "/api/v1/posts";

      const fileToSend = publicationType === "PDF" ? attachedFile ?? undefined : undefined;

      const response = await fetch(url, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
          ...(token ? { "X-Session-Token": token } : {}),
        },
        body: JSON.stringify({
          authorName,
          subject,
          grade: Number(grade),
          audience,
          type,
          publicationType,
          title,
          description,
          file: fileToSend,
        }),
      });
      const body = (await response.json()) as CreatePostResponse;

      if (!response.ok || !body.data?.post) {
        setError(body.error?.message ?? t("postForm.errorDefault"));
        return;
      }

      setPublishedGrade(body.data.post.grade ?? Number(grade));
      setPublishedMode(body.data.post.publicationType ?? publicationType);
      setHasUploadedFile(Boolean(body.data.post.hasFile));
      setTitle("");
      setDescription("");
      setAttachedFile(null);
      setFileError(null);
      if (onPostCreated) {
        onPostCreated();
      }
    } catch {
      setError(t("postForm.errorRetry"));
    } finally {
      setIsSubmitting(false);
    }
  }

  const fileMode = publicationType === "PDF";

  return (
    <form className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[0_18px_45px_var(--shadow-tint)] sm:p-8" onSubmit={submit}>
      <div className="flex items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--sky-350)] text-[var(--brand)]"><FilePenLine aria-hidden="true" size={23} /></div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">{t("postForm.title")}</h1>
          <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{t("postForm.description")}</p>
        </div>
      </div>

      {/* Mode de publication : document PDF ou publication directe */}
      <fieldset className="mt-7">
        <legend className="text-sm font-semibold text-[var(--ink)]">{t("publicationMode.label")}</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <button
            aria-pressed={fileMode}
            className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-start transition ${
              fileMode
                ? "border-[var(--brand)] bg-[var(--sky-250)] shadow-[0_10px_24px_var(--shadow-brand)]"
                : "border-[var(--border-sky-300)] bg-[var(--surface)] hover:border-[var(--border-sky-900)] hover:bg-[var(--sky-150)]"
            }`}
            onClick={() => selectMode("PDF")}
            type="button"
          >
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${fileMode ? "bg-[var(--brand)] text-[var(--on-brand)]" : "bg-[var(--border-sky-250)] text-[var(--brand)]"}`}>
              <FileText aria-hidden="true" size={20} />
            </span>
            <span>
              <span className="flex items-center gap-2 text-sm font-extrabold text-[var(--ink)]">
                {t("publicationMode.pdfTitle")}
                {fileMode ? <CheckCircle2 aria-hidden="true" className="text-[var(--brand)]" size={15} /> : null}
              </span>
              <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">{t("publicationMode.pdfDescription")}</span>
            </span>
          </button>

          <button
            aria-pressed={!fileMode}
            className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-start transition ${
              !fileMode
                ? "border-[var(--brand)] bg-[var(--sky-250)] shadow-[0_10px_24px_var(--shadow-brand)]"
                : "border-[var(--border-sky-300)] bg-[var(--surface)] hover:border-[var(--border-sky-900)] hover:bg-[var(--sky-150)]"
            }`}
            onClick={() => selectMode("PUBLICATION")}
            type="button"
          >
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${!fileMode ? "bg-[var(--brand)] text-[var(--on-brand)]" : "bg-[var(--border-sky-250)] text-[var(--brand)]"}`}>
              <Megaphone aria-hidden="true" size={20} />
            </span>
            <span>
              <span className="flex items-center gap-2 text-sm font-extrabold text-[var(--ink)]">
                {t("publicationMode.publicationTitle")}
                {!fileMode ? <CheckCircle2 aria-hidden="true" className="text-[var(--brand)]" size={15} /> : null}
              </span>
              <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">{t("publicationMode.publicationDescription")}</span>
            </span>
          </button>
        </div>
        <p aria-live="polite" className="mt-2 text-xs font-medium text-[var(--text-slate-600)]">
          {fileMode ? t("publicationMode.pdfOnlyHint") : t("publicationMode.publicationHint")}
        </p>
      </fieldset>

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <Field label={t("postForm.authorLabel")} htmlFor="author-name">
          <input autoComplete="name" className="field" id="author-name" maxLength={100} onChange={(event) => setAuthorName(event.target.value)} required value={authorName} />
        </Field>
        <Field label={t("postForm.subjectLabel")} htmlFor="subject">
          <input className="field" id="subject" maxLength={80} onChange={(event) => setSubject(event.target.value)} placeholder={t("postForm.subjectPlaceholder")} required value={subject} />
        </Field>
        <Field label={t("postForm.gradeLabel")} htmlFor="grade">
          <select className="field" id="grade" onChange={(event) => setGrade(event.target.value)} value={grade}>
            {allowSchoolWide ? <option value="0">{t("common.schoolWideLong")}</option> : null}
            {[1, 2, 3, 4, 5, 6].map((level) => <option key={level} value={level}>{t("common.gradeOption", { grade: level })}</option>)}
          </select>
        </Field>
        <Field label={t("postForm.audienceLabel")} htmlFor="post-audience">
          <select className="field" id="post-audience" onChange={(event) => setAudience(event.target.value as "ALL" | "STUDENTS" | "PARENTS" | "TEACHERS")} value={audience}>
            <option value="ALL">{t("postForm.audienceAll")}</option>
            <option value="TEACHERS">{t("postForm.audienceTeachers")}</option>
            <option value="STUDENTS">{t("postForm.audienceStudents")}</option>
            <option value="PARENTS">{t("postForm.audienceParents")}</option>
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label={t("postForm.typeLabel")} htmlFor="post-type">
            <select className="field" id="post-type" onChange={(event) => setType(event.target.value)} value={type}>
              <option value="EXERCISE">{t("postForm.typeExercise")}</option>
              <option value="EXAM">{t("postForm.typeExam")}</option>
              <option value="LESSON_NOTE">{t("postForm.typeLesson")}</option>
              <option value="ANNOUNCEMENT">{t("postForm.typeAnnouncement")}</option>
            </select>
          </Field>
        </div>
      </div>

      <div className="mt-5 grid gap-5">
        <Field label={t("postForm.titleLabel")} htmlFor="title">
          <input className="field" id="title" maxLength={160} onChange={(event) => setTitle(event.target.value)} placeholder={t("postForm.titlePlaceholder")} required value={title} />
        </Field>
        <Field label={t("postForm.descriptionLabel")} htmlFor="description">
          <textarea className="field min-h-32 resize-y py-3" id="description" maxLength={4000} onChange={(event) => setDescription(event.target.value)} placeholder={t("postForm.descriptionPlaceholder")} required value={description} />
        </Field>
      </div>

      {fileMode ? (
        <div className="mt-5">
          <span className="block text-sm font-semibold text-[var(--ink)]">{t("postForm.fileLabel")}</span>
          <div className="mt-2">
            {attachedFile ? (
              <div className="flex items-center justify-between rounded-2xl border border-[var(--border-sky-950)] bg-[var(--sky-250)] p-4">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-xl bg-[var(--surface)] text-[var(--brand)] shadow-sm">
                    <FileText aria-hidden="true" size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[var(--ink)]">{attachedFile.fileName}</p>
                    <p className="text-xs text-[var(--muted)]">{formatFileSize(attachedFile.size, locale)} · {t("postForm.fileReady")}</p>
                  </div>
                </div>
                <button
                  aria-label={t("postForm.fileRemove")}
                  className="grid size-8 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--danger)]"
                  onClick={() => setAttachedFile(null)}
                  type="button"
                >
                  <X aria-hidden="true" size={18} />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-input)] bg-[var(--sky-100)] p-6 text-center transition hover:border-[var(--brand)] hover:bg-[var(--sky-200)]">
                <UploadCloud aria-hidden="true" className="text-[var(--brand)]" size={30} />
                <span className="mt-2 text-sm font-bold text-[var(--ink)]">{t("postForm.filePick")}</span>
                <span className="mt-1 text-xs text-[var(--muted)]">{t("postForm.filePickHint")}</span>
                <input
                  accept=".pdf,application/pdf"
                  className="sr-only"
                  onChange={handleFileChange}
                  type="file"
                />
              </label>
            )}
          </div>
          {fileError ? <p aria-live="polite" className="mt-2 text-xs font-semibold text-[var(--danger)]" role="alert">{fileError}</p> : null}
        </div>
      ) : null}

      {error ? <p aria-live="polite" className="mt-5 rounded-xl bg-[var(--alert-100)] px-4 py-3 text-sm font-medium text-[var(--danger)]" role="alert">{error}</p> : null}
      {publishedGrade !== null ? (
        <div className="mt-5 rounded-xl bg-[var(--mint-100)] px-4 py-3 text-sm text-[var(--text-mint-700)]" role="status">
          <span className="flex items-center gap-2 font-bold">
            <CheckCircle2 aria-hidden="true" size={18} />{" "}
            {publishedGrade === 0
              ? t("postForm.successSchool")
              : t("postForm.successGrade", { grade: publishedGrade })}
            {publishedMode === "PDF" && hasUploadedFile ? t("postForm.successWithPdf") : ""}
            {t("postForm.successDone")}
          </span>
          <Link className="mt-2 inline-block font-bold underline underline-offset-4" href={publishedGrade === 0 ? "/student-space" : `/student-space/grade/${publishedGrade}`}>
            {publishedGrade === 0 ? t("postForm.viewSchool") : t("postForm.viewGrade", { grade: publishedGrade })}
          </Link>
        </div>
      ) : null}

      <button className="mt-7 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-5 text-sm font-bold text-[var(--on-brand)] shadow-sm transition hover:bg-[var(--brand-strong)] disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting} type="submit">
        {isSubmitting ? <LoaderCircle aria-hidden="true" className="animate-spin" size={18} /> : <Send aria-hidden="true" size={18} />}
        {isSubmitting ? t("postForm.submitting") : t("postForm.submit")}
      </button>
    </form>
  );
}

function Field({
  children,
  htmlFor,
  label,
}: Readonly<{ children: ReactNode; htmlFor: string; label: string }>): ReactNode {
  return <label className="grid gap-2 text-sm font-semibold text-[var(--ink)]" htmlFor={htmlFor}>{label}{children}</label>;
}
