import type { Locale, PageKey } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import Footer from "./Footer";
import Header from "./Header";
import { RestorePosition } from "./LanguageSwitcher";
import DemoBar from "./platform/DemoBar";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as React.CSSProperties;

/**
 * The frame shared by the account pages (registration, login): a dark page
 * with the introduction on the left and a white form card on the right.
 *
 * Phones read top to bottom: introduction, form, then `aside`.
 * Wide screens put the form beside the other two, with its top edge level
 * with the top of the headline and the small label above that line. The
 * grid that does this is `.auth-grid` in src/app/auth.css.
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
  title: React.ReactNode;
  accent: React.ReactNode;
  intro: React.ReactNode;
  /** the form card */
  children: React.ReactNode;
  /** what sits under the introduction */
  aside: React.ReactNode;
}) {
  const dictionary = getDictionary(locale);

  return (
    <>
      <RestorePosition />
      <Header locale={locale} page={page} t={dictionary.header} account={dictionary.account} />
      <main>
        <section id={page} className="hero-bg auth relative isolate overflow-hidden text-white">
          <div aria-hidden className="auth-dots" />
          <div aria-hidden className="auth-glow" />

          <div className="auth-grid relative mx-auto max-w-[1320px] px-5 pb-20 pt-[124px] sm:px-8 lg:px-10 lg:pb-28 lg:pt-[164px]">
            {/* on wide screens this wrapper dissolves, so the label and the
                headline block take their own places in the grid */}
            <div className="auth-intro">
              <p className="eyebrow fade-up" style={delay(0.05)}>
                {eyebrow}
              </p>
              <div className="auth-heading fade-up" style={delay(0.05)}>
                <h1 className="display auth-title">
                  {title}
                  <br />
                  <em className="text-sun">{accent}</em>
                </h1>
                <p className="mt-6 max-w-[500px] text-[18px] leading-[1.55] text-white/75 sm:text-[19px]">
                  {intro}
                </p>
              </div>
            </div>

            <div className="auth-form fade-up" style={delay(0.18)}>
              {children}
            </div>

            <div className="auth-aside fade-up" style={delay(0.3)}>
              {aside}
            </div>
          </div>
        </section>
      </main>
      <Footer locale={locale} page={page} t={dictionary.footer} header={dictionary.header} />
      <DemoBar t={dictionary.demo} closeLabel={dictionary.common.close} />
    </>
  );
}
