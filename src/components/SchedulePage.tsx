import { pageHref, type Locale } from "@/i18n/config";
import { getDictionary, getMarketNames } from "@/i18n";
import Footer from "./Footer";
import Header from "./Header";
import { RestorePosition } from "./LanguageSwitcher";
import ScheduleList from "./platform/ScheduleList";

/**
 * The full omnibus schedule in one language: every upcoming wave with its
 * four dates and its price. Rendered at /schedule/ and /<locale>/schedule/.
 * The waves themselves are loaded by the page, from the platform.
 */
export default function SchedulePage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);

  return (
    <>
      <RestorePosition />
      <Header locale={locale} page="schedule" t={t.header} account={t.account} />
      <main>
        <section id="schedule" className="hero-bg relative text-white">
          <div className="pf-hero mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
            <p className="eyebrow fade-up">{t.schedule.eyebrow}</p>
            <h1 className="display pf-hero-title fade-up mt-5">
              {t.schedule.title}
              <br />
              <em className="text-sun">{t.schedule.accent}</em>
            </h1>
            <p className="fade-up mt-6 max-w-[620px] text-[18px] leading-[1.55] text-white/75 sm:text-[19px]">
              {t.schedule.intro}
            </p>
          </div>
        </section>

        <section id="waves" className="pf-sheet">
          <div className="mx-auto min-h-[420px] max-w-[1320px] px-5 pb-24 pt-12 sm:px-8 sm:pt-14 lg:px-10">
            <ScheduleList
              locale={locale}
              names={getMarketNames(locale)}
              t={{
                schedule: t.schedule,
                timings: t.timings,
                phases: t.phases,
                price: t.price,
                waves: t.waves,
                bookPrompt: t.bookPrompt,
                common: t.common,
                errors: t.errors,
                wavesLive: t.wavesLive,
                calendar: t.calendar,
              }}
              links={{
                portal: pageHref(locale, "portal"),
                login: pageHref(locale, "login"),
                register: pageHref(locale, "register"),
              }}
            />
          </div>
        </section>
      </main>
      <Footer locale={locale} page="schedule" t={t.footer} header={t.header} />
    </>
  );
}
