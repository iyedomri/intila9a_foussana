import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { isRequestSameOrigin } from "@/lib/request-origin";
import { LOCALE_COOKIE, resolveLocale } from "@/lib/i18n/config";

const API_PREFIX = "/api/";

function contentSecurityPolicy(): string {
  const isDevelopment = process.env.NODE_ENV !== "production";
  const scriptSource = isDevelopment
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'";
  const connectSource = isDevelopment
    ? "connect-src 'self' ws: wss:"
    : "connect-src 'self'";
  const frameAncestors = isDevelopment
    ? "frame-ancestors *"
    : "frame-ancestors 'none'";

  return [
    "default-src 'self'",
    scriptSource,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    connectSource,
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    frameAncestors,
    "upgrade-insecure-requests",
  ].join("; ");
}

function secureHeaders(response: NextResponse): void {
  response.headers.set("Content-Security-Policy", contentSecurityPolicy());
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");

  if (process.env.NODE_ENV === "production") {
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
    response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }
}

function isAllowedApiOrigin(request: NextRequest): boolean {
  return !request.headers.get("origin") || isRequestSameOrigin(request);
}

/**
 * Normalizes the locale cookie so a tampered or stale value never reaches the
 * server renderer: only the supported short tags "fr" and "ar" are accepted.
 * This is a display preference, not an authorization decision.
 */
function normalizeLocaleCookie(request: NextRequest, response: NextResponse): void {
  const raw = request.cookies.get(LOCALE_COOKIE)?.value;

  if (raw === undefined) {
    return;
  }

  const normalized = resolveLocale(raw);

  if (raw !== normalized) {
    response.cookies.set(LOCALE_COOKIE, normalized, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }
}

export function proxy(request: NextRequest): NextResponse {
  if (request.nextUrl.pathname.startsWith(API_PREFIX) && !isAllowedApiOrigin(request)) {
    const response = NextResponse.json(
      { error: { code: "CORS_REJECTED", message: "Cross-origin requests are not allowed." } },
      { status: 403 },
    );
    secureHeaders(response);
    return response;
  }

  const response = NextResponse.next();
  secureHeaders(response);
  normalizeLocaleCookie(request, response);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
