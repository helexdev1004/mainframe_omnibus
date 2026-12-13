import PortalPage from "@/components/PortalPage";
import { buildMetadata } from "@/components/RootShell";
import { DEFAULT_LOCALE } from "@/i18n/config";

export const metadata = buildMetadata(DEFAULT_LOCALE, "portal");

export default function Page() {
  return <PortalPage locale={DEFAULT_LOCALE} />;
}
