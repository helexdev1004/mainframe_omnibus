import type { Metadata } from "next";
import RegisterPage from "@/components/RegisterPage";
import { buildMetadata } from "@/components/RootShell";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";

// The languages this is generated for come from the layout's generateStaticParams.

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return buildMetadata(isLocale(lang) ? lang : DEFAULT_LOCALE, "register");
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  return <RegisterPage locale={isLocale(lang) ? lang : DEFAULT_LOCALE} />;
}
