import type { Dictionary } from "@/i18n/dictionaries/en";
import ForAccount from "./ForAccount";
import { ArrowRight } from "./Icons";
import Reveal from "./Reveal";

/**
 * How it works: the whole way from a first request for access to the
 * results, in six steps on one dark panel.
 *
 * Step 1 is the visitor's own, so it is the one in yellow, and the button
 * beside the heading does it; those who already have an account are pointed
 * to log in. The steps run in one row on wide screens, in two rows of three
 * on tablets, and down a line on phones (src/app/how-it-works.css).
 */
export default function HowItWorks({
  t,
  registerHref,
  loginHref,
}: {
  t: Dictionary["how"];
  /** the "Request access" page in this language */
  registerHref: string;
  /** the login page in this language */
  loginHref: string;
}) {
  return (
    <section id="how-it-works" className="hiw">
      <div aria-hidden className="hiw-glow" />

      <div className="relative mx-auto max-w-[1320px] px-5 pb-24 pt-10 sm:px-8 lg:px-10 lg:pb-32 lg:pt-14">
        <Reveal>
          <div className="journey">
            <div aria-hidden className="journey-glow" />

            <div className="journey-head">
              <div>
                <p className="eyebrow text-sun">{t.eyebrow}</p>
                <h2 className="display mt-4 max-w-[640px] text-[clamp(2rem,3.4vw,3.1rem)] text-white [text-wrap:balance]">
                  {t.title}
                </h2>
              </div>
              {/* for a visitor only: someone logged in has done steps 1 and 2 */}
              <ForAccount
                guest={
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                    <a href={registerHref} className="btn btn-sun h-[54px] px-7 text-[16px]">
                      {t.cta}
                      <ArrowRight size={18} />
                    </a>
                    <p className="text-[15px] text-white/65">
                      {t.haveAccount}{" "}
                      <a href={loginHref} className="journey-login">
                        {t.login}
                      </a>
                    </p>
                  </div>
                }
                client={null}
              />
            </div>

            <ol className="journey-steps">
              {t.steps.map((step, index) => (
                <li key={step.title} className="journey-step" data-first={index === 0 || undefined}>
                  <span aria-hidden className="journey-number">
                    {index + 1}
                  </span>
                  <h3 className="journey-title">{step.title}</h3>
                  <p className="journey-body">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
