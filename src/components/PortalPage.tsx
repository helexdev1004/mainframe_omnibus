import { pageHref, type Locale } from "@/i18n/config";
import { getDictionary, getMarketNames } from "@/i18n";
import PortalApp from "./portal/PortalApp";

/**
 * The client portal in one language, at /portal/ and /<locale>/portal/.
 * Everything on it is loaded once the page is open, for the person who is
 * logged in; the static page itself holds only the copy.
 */
export default function PortalPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <PortalApp
      locale={locale}
      names={getMarketNames(locale)}
      t={{
        portal: t.portal,
        timings: t.timings,
        phases: t.phases,
        price: t.price,
        waves: t.waves,
        schedule: t.schedule,
        errors: t.errors,
        common: t.common,
        account: t.account,
        demo: t.demo,
        header: t.header,
        calendar: t.calendar,
      }}
      links={{ home: pageHref(locale), login: pageHref(locale, "login") }}
    />
  );
}
