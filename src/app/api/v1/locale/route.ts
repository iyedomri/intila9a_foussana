import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";
import { apiError } from "@/server/security/api-response";
import { hasValidMutationOrigin } from "@/server/security/csrf";

/**
 * Persists the language preference as an httpOnly-capable, SameSite=Lax cookie.
 * This endpoint only stores a display preference; it grants no authority, so it
 * is deliberately available to anonymous visitors as well as signed-in users.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!hasValidMutationOrigin(request)) {
    return apiError("CSRF_REJECTED", "The request could not be verified.", 403);
  }

  const body: unknown = await request.json().catch(() => null);
  const locale = (body as { locale?: unknown } | null)?.locale;

  if (!isLocale(locale)) {
    return apiError("INVALID_INPUT", "Unsupported language.", 400);
  }

  const response = NextResponse.json(
    { data: { locale } },
    { headers: { "Cache-Control": "no-store" } },
  );

  response.cookies.set(LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  return response;
}
