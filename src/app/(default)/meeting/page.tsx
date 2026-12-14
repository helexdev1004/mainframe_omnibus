import MeetingPage from "@/components/MeetingPage";
import { buildMetadata } from "@/components/RootShell";
import { DEFAULT_LOCALE } from "@/i18n/config";

export const metadata = buildMetadata(DEFAULT_LOCALE, "meeting");

export default function Page() {
  return <MeetingPage locale={DEFAULT_LOCALE} />;
}
