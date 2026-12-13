import PasswordPage from "@/components/PasswordPage";
import { buildMetadata } from "@/components/RootShell";
import { DEFAULT_LOCALE } from "@/i18n/config";

export const metadata = buildMetadata(DEFAULT_LOCALE, "password");

export default function Page() {
  return <PasswordPage locale={DEFAULT_LOCALE} />;
}
