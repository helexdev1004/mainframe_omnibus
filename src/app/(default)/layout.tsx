import type { Viewport } from "next";
import RootShell, { buildMetadata } from "@/components/RootShell";
import { DEFAULT_LOCALE } from "@/i18n/config";

// Root layout for the default language, served at the site root.
// The other languages have their own root layout in app/[lang].

export const metadata = buildMetadata(DEFAULT_LOCALE);

export const viewport: Viewport = { themeColor: "#0d0d0e" };

export default function DefaultLayout({ children }: { children: React.ReactNode }) {
  return <RootShell locale={DEFAULT_LOCALE}>{children}</RootShell>;
}
