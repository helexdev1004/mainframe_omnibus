import HomePage from "@/components/HomePage";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return <HomePage locale={isLocale(lang) ? lang : DEFAULT_LOCALE} />;
}
