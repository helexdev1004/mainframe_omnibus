import type { Metadata } from "next";
import { Newsreader, Wix_Madefor_Display } from "next/font/google";
import { getDictionary } from "@/i18n";
import { DEFAULT_LOCALE, LOCALES, localeHref, type Locale } from "@/i18n/config";
import "../app/globals.css";

// latin-ext covers the Polish and Turkish letters
const wix = Wix_Madefor_Display({
  subsets: ["latin", "latin-ext"],
  variable: "--font-wix",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
});

/**
 * <html> and <body> for a page in one language. Each language tree has its
 * own root layout (app/(default) and app/[lang]) so that <html lang> is
 * right in the static HTML; both render this.
 */
export default function RootShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return (
    <html lang={locale} className={`${wix.variable} ${newsreader.variable}`}>
      <body>{children}</body>
    </html>
  );
}

/**
 * Title and description in `locale`. When the deploy tells us the site's
 * public address (SITE_URL), search engines are also told where each
 * language version lives.
 */
export function buildMetadata(locale: Locale): Metadata {
  const { meta } = getDictionary(locale);
  const site = process.env.SITE_URL?.replace(/\/+$/, "");
  const address = (target: Locale) => `${site}${localeHref(target)}`;

  return {
    title: meta.title,
    description: meta.description,
    openGraph: { title: meta.title, description: meta.description, type: "website", locale },
    ...(site && {
      alternates: {
        canonical: address(locale),
        languages: {
          ...Object.fromEntries(LOCALES.map((target) => [target, address(target)])),
          "x-default": address(DEFAULT_LOCALE),
        },
      },
    }),
  };
}
