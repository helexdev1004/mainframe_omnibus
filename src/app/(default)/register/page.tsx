import RegisterPage from "@/components/RegisterPage";
import { buildMetadata } from "@/components/RootShell";
import { DEFAULT_LOCALE } from "@/i18n/config";

export const metadata = buildMetadata(DEFAULT_LOCALE, "register");

export default function Page() {
  return <RegisterPage locale={DEFAULT_LOCALE} />;
}
