import type { Locale, PageKey } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import Footer from "./Footer";
import Header from "./Header";
import { RestorePosition } from "./LanguageSwitcher";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as React.CSSProperties;

/**
 * The frame shared by the account pages (registration, login): a dark page
 * with the introduction on the left and a white form card on the right.
 *
 * Phones read top to bottom: introduction, form, then `aside`.
 * Wide screens keep the form beside the other two.
 */
export default function AuthLayout({
  locale,
  page,
  eyebrow,
  title,
  accent,
  intro,
  children,
  aside,
}: {
  locale: Locale;
  page: Exclude<PageKey, "home">;
  eyebrow: string;
  /** the headline's first line; `accent` is its second, in yellow italics */
  title: string;
  accent: string;
  intro: string;
  /** the form card */
  children: React.ReactNode;
  /** what sits under the introduction */
  aside: React.ReactNode;
}) {
  const dictionary = getDictionary(locale);

  return (
    <>
      <RestorePosition />
      <Header locale={locale} page={page} t={dictionary.header} />
      <main>
        <section id={page} className="hero-bg auth relative isolate overflow-hidden text-white">
          <div aria-hidden className="auth-dots" />
          <div aria-hidden className="auth-glow" />

          <div className="relative mx-auto grid max-w-[1320px] gap-x-16 gap-y-10 px-5 pb-20 pt-[124px] sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,540px)] lg:grid-rows-[auto_1fr] lg:gap-y-12 lg:px-10 lg:pb-28 lg:pt-[164px]">
            <div className="fade-up lg:col-start-1 lg:row-start-1" style={delay(0.05)}>
              <p className="eyebrow">{eyebrow}</p>
              <h1 className="display mt-5 text-[clamp(2.5rem,4.6vw,4.1rem)]">
                {title}
                <br />
                <em className="text-sun">{accent}</em>
              </h1>
              <p className="mt-6 max-w-[500px] text-[18px] leading-[1.55] text-white/75 sm:text-[19px]">
                {intro}
              </p>
            </div>

            <div
              className="fade-up lg:col-start-2 lg:row-span-2 lg:row-start-1"
              style={delay(0.18)}
            >
              {children}
            </div>

            <div className="fade-up lg:col-start-1 lg:row-start-2" style={delay(0.3)}>
              {aside}
            </div>
          </div>
        </section>
      </main>
      <Footer locale={locale} page={page} t={dictionary.footer} header={dictionary.header} />
    </>
  );
}
