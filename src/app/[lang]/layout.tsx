import type { Metadata, Viewport } from "next";
import RootShell, { buildMetadata } from "@/components/RootShell";
import { DEFAULT_LOCALE, LOCALES, isLocale } from "@/i18n/config";

// Root layout for every language other than the default one: /fr/, /de/, …
// Only the languages listed in src/i18n/config.ts exist; anything else is a 404.

type Props = { params: Promise<{ lang: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.filter((locale) => locale !== DEFAULT_LOCALE).map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return buildMetadata(isLocale(lang) ? lang : DEFAULT_LOCALE);
}

export const viewport: Viewport = { themeColor: "#0d0d0e" };

export default async function LocaleLayout({
  children,
  params,
}: Props & { children: React.ReactNode }) {
  const { lang } = await params;
  return <RootShell locale={isLocale(lang) ? lang : DEFAULT_LOCALE}>{children}</RootShell>;
}
