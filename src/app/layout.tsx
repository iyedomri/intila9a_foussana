import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

import { I18nProvider } from "@/lib/i18n/client";
import { directionFor, htmlLangFor } from "@/lib/i18n/config";
import { getRequestLocale } from "@/lib/i18n/server";
import { themeAttributeFor } from "@/lib/theme/config";
import { getRequestTheme } from "@/lib/theme/server";
import { themeBootScript } from "@/lib/theme/boot-script";

export const metadata: Metadata = {
  title: {
    default: "Intila9a Foussana",
    template: "%s · Intila9a Foussana",
  },
  description: "Private elementary school portal for grades 1 through 6.",
  robots: {
    index: false,
    follow: false,
  },
};

const perfMeasurePatch = `
(function() {
  function patch(orig) {
    if (typeof orig !== "function") return orig;
    return function(name, startOrOptions, endMark) {
      try {
        if (startOrOptions && typeof startOrOptions === "object") {
          var start = startOrOptions.start;
          var end = startOrOptions.end;
          if ((typeof start === "number" && start < 0) || (typeof end === "number" && end < 0)) {
            startOrOptions = Object.assign({}, startOrOptions, {
              start: typeof start === "number" && start < 0 ? 0 : start,
              end: typeof end === "number" && end < 0 ? 0 : end
            });
          }
        }
        return orig.call(this, name, startOrOptions, endMark);
      } catch (e) {
        // Prevent dev-mode negative timestamp profiling errors from crashing UI
      }
    };
  }
  if (typeof window !== "undefined") {
    if (typeof Performance !== "undefined" && Performance.prototype && Performance.prototype.measure) {
      Performance.prototype.measure = patch(Performance.prototype.measure);
    }
    if (window.performance && window.performance.measure) {
      window.performance.measure = patch(window.performance.measure);
    }
  }
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>): Promise<ReactNode> {
  // The language cookie is read on every request so server-rendered text, the
  // document language and the text direction always agree. Rendering is dynamic
  // because of that cookie; the app is a private portal, so this is intended.
  const locale = await getRequestLocale();
  const theme = await getRequestTheme();
  const themeAttribute = themeAttributeFor(theme);

  return (
    <html
      data-theme={themeAttribute ?? undefined}
      dir={directionFor(locale)}
      lang={htmlLangFor(locale)}
      style={themeAttribute ? { colorScheme: themeAttribute } : undefined}
      suppressHydrationWarning
    >
      <head>
        {/*
          The theme bootstrap runs before the body paints, so a visitor who
          chose dark never sees a white flash while React hydrates.
        */}
        <script
          dangerouslySetInnerHTML={{ __html: themeBootScript() }}
          suppressHydrationWarning
        />
        <script
          dangerouslySetInnerHTML={{ __html: perfMeasurePatch }}
          suppressHydrationWarning
        />
      </head>
      <body>
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
