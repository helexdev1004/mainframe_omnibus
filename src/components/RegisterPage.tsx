import { pageHref, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import Footer from "./Footer";
import Header from "./Header";
import { RestorePosition } from "./LanguageSwitcher";
import RegisterForm from "./RegisterForm";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as React.CSSProperties;

/**
 * The registration page in one language: a request for access, since
 * accounts are created by the team. Rendered at /register/ and
 * /<locale>/register/.
 */
export default function RegisterPage({ locale }: { locale: Locale }) {
  const dictionary = getDictionary(locale);
  const t = dictionary.register;

  return (
    <>
      <RestorePosition />
      <Header locale={locale} page="register" t={dictionary.header} />
      <main>
        <section id="register" className="hero-bg reg relative isolate overflow-hidden text-white">
          <div aria-hidden className="reg-dots" />
          <div aria-hidden className="reg-glow" />

          {/* Phones read top to bottom: intro, form, what happens next.
              Wide screens keep the form beside the other two. */}
          <div className="relative mx-auto grid max-w-[1320px] gap-x-16 gap-y-10 px-5 pb-20 pt-[124px] sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,540px)] lg:grid-rows-[auto_1fr] lg:gap-y-12 lg:px-10 lg:pb-28 lg:pt-[164px]">
            <div className="fade-up lg:col-start-1 lg:row-start-1" style={delay(0.05)}>
              <p className="eyebrow">{t.eyebrow}</p>
              <h1 className="display mt-5 text-[clamp(2.5rem,4.6vw,4.1rem)]">
                {t.title}
                <br />
                <em className="text-sun">{t.accent}</em>
              </h1>
              <p className="mt-6 max-w-[500px] text-[18px] leading-[1.55] text-white/75 sm:text-[19px]">
                {t.intro}
              </p>
            </div>

            <div
              className="fade-up lg:col-start-2 lg:row-span-2 lg:row-start-1"
              style={delay(0.18)}
            >
              <RegisterForm t={t} homeHref={pageHref(locale)} />
            </div>

            <div className="fade-up lg:col-start-1 lg:row-start-2" style={delay(0.3)}>
              <h2 className="reg-next-title">{t.nextTitle}</h2>
              <ol className="reg-next">
                {t.next.map((step, index) => (
                  <li key={step.title}>
                    <span aria-hidden className="reg-next-number">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-[16.5px] font-bold leading-snug">{step.title}</p>
                      <p className="mt-1 text-[15px] leading-[1.45] text-white/65">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </main>
      <Footer locale={locale} page="register" t={dictionary.footer} header={dictionary.header} />
    </>
  );
}
