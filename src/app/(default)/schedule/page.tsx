import SchedulePage from "@/components/SchedulePage";
import { buildMetadata } from "@/components/RootShell";
import { DEFAULT_LOCALE } from "@/i18n/config";

export const metadata = buildMetadata(DEFAULT_LOCALE, "schedule");

export default function Page() {
  return <SchedulePage locale={DEFAULT_LOCALE} />;
}
