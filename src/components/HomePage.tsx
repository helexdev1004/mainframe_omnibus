import { pageHref, type Locale } from "@/i18n/config";
import { getDictionary, getMarketNames, getMarkets } from "@/i18n";
import { todayIn } from "@/platform/core/dates";
import { demoSchedule } from "@/platform/core/demoSchedule";
import { BASE_PATH, IS_DEMO } from "@/platform/mode";
import CallToAction from "./CallToAction";
import Footer from "./Footer";
import Header from "./Header";
import Hero from "./Hero";
import HowItWorks from "./HowItWorks";
import { RestorePosition } from "./LanguageSwitcher";
import Markets from "./Markets";
import UpcomingWaves from "./UpcomingWaves";
import { toMonthViews } from "./waves-view";
import WhyMainframe from "./WhyMainframe";

/** The homepage in one language. Rendered at / (English) and at /<locale>/. */
export default function HomePage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const names = getMarketNames(locale);
  // The schedule lives in the platform and is loaded by the page. The demo's
  // sample schedule is a function of the date, so the static page can be
  // built with it already in place; a real schedule is only known live.
  const initial = IS_DEMO ? toMonthViews(demoSchedule(todayIn(new Date())), locale, names, t) : null;
  const nextWave = initial?.[0]?.waves[0];
  // for someone logged in, in place of "Request access"
  const signedIn = {
    book: { label: t.portal.nav.waves, href: `${pageHref(locale, "portal")}?view=waves` },
    admin: { label: t.portal.adminLink, href: `${BASE_PATH}/admin/` },
  };

  return (
    <>
      <RestorePosition />
      <Header locale={locale} t={t.header} account={t.account} />
      <main>
        <Hero
          t={t.hero}
          locale={locale}
          names={names}
          next={nextWave ? { country: nextWave.country, when: nextWave.when } : null}
          meetingHref={pageHref(locale, "meeting")}
          registerHref={pageHref(locale, "register")}
          scheduleHref={pageHref(locale, "schedule")}
          waves={t.waves}
          signedIn={signedIn}
        />
        <UpcomingWaves
          locale={locale}
          t={{
            waves: t.waves,
            price: t.price,
            wavesLive: t.wavesLive,
            bookPrompt: t.bookPrompt,
            common: t.common,
            team: {
              booked: t.portal.card.booked,
              questions: t.portal.card.questions,
              includedLeft: t.portal.card.includedLeft,
              freeLeft: t.portal.card.freeLeft,
              extraEach: t.portal.card.extraEach,
              includedThen: t.portal.card.includedThen,
              freeThen: t.portal.card.freeThen,
              addQuestions: t.portal.card.addQuestions,
            },
            request: { title: t.portal.request.title, body: t.portal.request.body },
          }}
          names={names}
          initial={initial}
          links={{
            schedule: pageHref(locale, "schedule"),
            portal: pageHref(locale, "portal"),
            login: pageHref(locale, "login"),
            register: pageHref(locale, "register"),
          }}
        />
        <HowItWorks
          t={t.how}
          registerHref={pageHref(locale, "register")}
          loginHref={pageHref(locale, "login")}
        />
        <Markets t={t.markets} markets={getMarkets(locale)} />
        <WhyMainframe t={t.why} />
        <CallToAction
          t={t.cta}
          registerHref={pageHref(locale, "register")}
          meetingHref={pageHref(locale, "meeting")}
          signedIn={signedIn}
        />
      </main>
      <Footer locale={locale} t={t.footer} header={t.header} />
    </>
  );
}
