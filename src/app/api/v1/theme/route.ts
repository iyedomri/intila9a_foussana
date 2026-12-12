import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { apiError } from "@/server/security/api-response";
import { hasValidMutationOrigin } from "@/server/security/csrf";
import { THEME_COOKIE_NAME, isTheme, themeCookieOptions } from "@/lib/theme/config";

/**
 * Persists the appearance preference. Like the language cookie this only stores
 * a presentation choice, so anonymous visitors may call it; the CSRF and
 * same-origin checks still guard it against third-party writes.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!hasValidMutationOrigin(request)) {
    return apiError("CSRF_REJECTED", "The request could not be verified.", 403);
  }

  const body: unknown = await request.json().catch(() => null);
  const theme = (body as { theme?: unknown } | null)?.theme;

  if (!isTheme(theme)) {
    return apiError("INVALID_INPUT", "Unsupported appearance.", 400);
  }

  const response = NextResponse.json(
    { data: { theme } },
    { headers: { "Cache-Control": "no-store" } },
  );

  response.cookies.set(
    THEME_COOKIE_NAME,
    theme,
    themeCookieOptions(process.env.NODE_ENV === "production"),
  );

  return response;
}
