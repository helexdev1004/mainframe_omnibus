import type { Metadata } from "next";
import PasswordPage from "@/components/PasswordPage";
import { buildMetadata } from "@/components/RootShell";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";

// The languages this is generated for come from the layout's generateStaticParams.

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return buildMetadata(isLocale(lang) ? lang : DEFAULT_LOCALE, "password");
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  return <PasswordPage locale={isLocale(lang) ? lang : DEFAULT_LOCALE} />;
}
