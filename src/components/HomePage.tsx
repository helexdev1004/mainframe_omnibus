import { pageHref, type Locale } from "@/i18n/config";
import { getDictionary, getMarkets, getSchedule } from "@/i18n";
import CallToAction from "./CallToAction";
import Footer from "./Footer";
import Header from "./Header";
import Hero from "./Hero";
import HowItWorks from "./HowItWorks";
import { RestorePosition } from "./LanguageSwitcher";
import Markets from "./Markets";
import UpcomingWaves from "./UpcomingWaves";
import WhyMainframe from "./WhyMainframe";

/** The homepage in one language. Rendered at / (English) and at /<locale>/. */
export default function HomePage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const schedule = getSchedule(locale);
  const [nextMonth] = schedule;
  const [nextWave] = nextMonth.waves;

  return (
    <>
      <RestorePosition />
      <Header locale={locale} t={t.header} />
      <main>
        <Hero
          t={t.hero}
          next={{ country: nextWave.country, when: `${nextMonth.month} ${nextMonth.year}` }}
        />
        <UpcomingWaves t={t.waves} schedule={schedule} />
        <HowItWorks t={t.how} />
        <Markets t={t.markets} markets={getMarkets(locale)} />
        <WhyMainframe t={t.why} />
        <CallToAction t={t.cta} registerHref={pageHref(locale, "register")} />
      </main>
      <Footer locale={locale} t={t.footer} header={t.header} />
    </>
  );
}
