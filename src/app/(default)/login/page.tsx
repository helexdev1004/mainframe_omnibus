import LoginPage from "@/components/LoginPage";
import { buildMetadata } from "@/components/RootShell";
import { DEFAULT_LOCALE } from "@/i18n/config";

export const metadata = buildMetadata(DEFAULT_LOCALE, "login");

export default function Page() {
  return <LoginPage locale={DEFAULT_LOCALE} />;
}
