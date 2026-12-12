import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  getLatestDemoSessionForRole,
  getSessionFromCookieValue,
  SESSION_COOKIE_NAME,
} from "@/server/auth/session-service";
import { canCreatePosts } from "@/server/authorization/policy";
import { resolvePublicationType } from "@/server/posts/demo-post-store";
import { createPost, listAllPosts } from "@/server/posts/post-service";
import { apiError } from "@/server/security/api-response";
import { hasValidMutationOrigin } from "@/server/security/csrf";
import { createPostSchema, resolvedPublicationType } from "@/server/validators/post";

export async function GET(): Promise<NextResponse> {
  const posts = (await listAllPosts(false)).map((post) => ({
    id: post.id,
    authorName: post.authorName,
    authorRole: post.authorRole,
    subject: post.subject,
    grade: post.grade,
    title: post.title,
    description: post.description,
    type: post.type,
    audience: post.audience ?? "ALL",
    publicationType: resolvePublicationType(post.publicationType, Boolean(post.file)),
    hasFile: Boolean(post.file),
    fileName: post.file?.fileName,
    fileSize: post.file?.size,
    createdAt: post.createdAt.toISOString(),
  }));

  return NextResponse.json(
    { data: { posts } },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!hasValidMutationOrigin(request)) {
    return apiError("CSRF_REJECTED", "The request could not be verified.", 403);
  }

  const token =
    request.cookies.get(SESSION_COOKIE_NAME)?.value ??
    request.headers.get("x-session-token") ??
    request.nextUrl.searchParams.get("auth") ??
    undefined;

  const session =
    getSessionFromCookieValue(token) ??
    getLatestDemoSessionForRole("TEACHER") ??
    getLatestDemoSessionForRole("DIRECTOR");

  if (!session) {
    return apiError("UNAUTHENTICATED", "Authentication is required.", 401);
  }

  if (!canCreatePosts(session.principal)) {
    return apiError("FORBIDDEN", "You cannot create posts.", 403);
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = createPostSchema.safeParse(body);

  if (!parsed.success) {
    return apiError("INVALID_INPUT", "Please check the publication fields.", 400);
  }

  const publicationType = resolvedPublicationType(parsed.data);
  const post = await createPost({
    authorId: session.principal.id,
    authorName: parsed.data.authorName,
    authorRole: session.principal.role,
    subject: parsed.data.subject,
    grade: parsed.data.grade,
    title: parsed.data.title,
    description: parsed.data.description,
    type: parsed.data.type,
    audience: parsed.data.audience,
    publicationType,
    // A plain publication never stores a file even if one slipped through.
    file: publicationType === "PDF" && parsed.data.file
      ? {
          id: crypto.randomUUID(),
          fileName: parsed.data.file.fileName,
          mimeType: parsed.data.file.mimeType,
          size: parsed.data.file.size,
          dataBase64: parsed.data.file.dataBase64,
        }
      : undefined,
  });

  return NextResponse.json(
    {
      data: {
        post: {
          id: post.id,
          grade: post.grade,
          audience: post.audience,
          publicationType: resolvePublicationType(post.publicationType, Boolean(post.file)),
          hasFile: Boolean(post.file),
          fileName: post.file?.fileName,
          createdAt: post.createdAt.toISOString(),
        },
      },
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
