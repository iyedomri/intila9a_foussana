import { describe, expect, it } from "vitest";

import { createPostSchema, resolvedPublicationType } from "../../src/server/validators/post";

describe("teacher post validation", () => {
  const validPost = {
    authorName: "Nour Trabelsi",
    subject: "Mathématiques",
    grade: 1,
    type: "EXERCISE",
    title: "Révision des nombres",
    description: "Complétez les exercices 1 à 5.",
  };

  it("accepts a complete grade-scoped teacher post", () => {
    expect(createPostSchema.safeParse(validPost).success).toBe(true);
  });

  it("accepts a post with an attached PDF document", () => {
    const postWithPdf = {
      ...validPost,
      file: {
        fileName: "cours_fractions.pdf",
        mimeType: "application/pdf",
        size: 1024 * 50,
        dataBase64: "JVBERi0xLjQKJeLjz9MKMSAwIG9ia...",
      },
    };
    expect(createPostSchema.safeParse(postWithPdf).success).toBe(true);
  });

  it("accepts school-wide announcements with audience targeting", () => {
    const schoolWidePost = {
      ...validPost,
      grade: 0,
      type: "ANNOUNCEMENT",
      audience: "PARENTS",
    };
    const parsed = createPostSchema.safeParse(schoolWidePost);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.grade).toBe(0);
      expect(parsed.data.type).toBe("ANNOUNCEMENT");
      expect(parsed.data.audience).toBe("PARENTS");
    }

    const teacherOnlyPost = {
      ...validPost,
      grade: 0,
      type: "ANNOUNCEMENT",
      audience: "TEACHERS",
    };
    const parsedTeacher = createPostSchema.safeParse(teacherOnlyPost);
    expect(parsedTeacher.success).toBe(true);
    if (parsedTeacher.success) {
      expect(parsedTeacher.data.audience).toBe("TEACHERS");
    }
  });

  it("rejects files exceeding size limits", () => {
    const postWithBigFile = {
      ...validPost,
      file: {
        fileName: "huge.pdf",
        mimeType: "application/pdf",
        size: 20 * 1024 * 1024, // 20 MB > 15 MB
        dataBase64: "AAAA...",
      },
    };
    expect(createPostSchema.safeParse(postWithBigFile).success).toBe(false);
  });

  it("rejects unsupported grades and empty author data", () => {
    expect(createPostSchema.safeParse({ ...validPost, grade: 7 }).success).toBe(false);
    expect(createPostSchema.safeParse({ ...validPost, authorName: " " }).success).toBe(false);
    expect(createPostSchema.safeParse({ ...validPost, subject: "" }).success).toBe(false);
  });
});

describe("publication type selection (PDF document vs plain publication)", () => {
  const base = {
    authorName: "Nour Trabelsi",
    subject: "Mathématiques",
    grade: 2,
    type: "EXERCISE",
    title: "Fractions",
    description: "Exercices 1 à 5.",
  };

  const pdfFile = {
    fileName: "fractions.pdf",
    mimeType: "application/pdf",
    size: 2048,
    dataBase64: "JVBERi0xLjQK",
  };

  it("accepts a plain publication without any file", () => {
    const parsed = createPostSchema.safeParse({ ...base, publicationType: "PUBLICATION" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(resolvedPublicationType(parsed.data)).toBe("PUBLICATION");
    }
  });

  it("accepts a PDF document with an attached file", () => {
    const parsed = createPostSchema.safeParse({
      ...base,
      publicationType: "PDF",
      file: pdfFile,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(resolvedPublicationType(parsed.data)).toBe("PDF");
    }
  });

  it("rejects the PDF mode when no file is attached", () => {
    const parsed = createPostSchema.safeParse({ ...base, publicationType: "PDF" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const messages = parsed.error.issues.map((issue) => issue.message);
      expect(messages).toContain("PDF_FILE_REQUIRED");
    }
  });

  it("infers the mode from the file for older clients that omit publicationType", () => {
    const withFile = createPostSchema.safeParse({ ...base, file: pdfFile });
    const withoutFile = createPostSchema.safeParse(base);

    expect(withFile.success && resolvedPublicationType(withFile.data)).toBe("PDF");
    expect(withoutFile.success && resolvedPublicationType(withoutFile.data)).toBe("PUBLICATION");
  });

  it("rejects an unknown publication type", () => {
    expect(createPostSchema.safeParse({ ...base, publicationType: "VIDEO" }).success).toBe(false);
  });
});
