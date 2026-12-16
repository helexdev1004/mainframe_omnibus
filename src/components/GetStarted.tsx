import type { Dictionary } from "@/i18n/dictionaries/en";
import { ArrowRight } from "./Icons";
import Reveal from "./Reveal";

/**
 * "Getting started", under the steps of "How it works": how a new client
 * gets going, from requesting access to booking their first wave.
 *
 * Step 1 is the visitor's own, so it is the one in yellow and the button
 * beside the steps does it; steps 2 and 3 follow from it. Those who already
 * have an account are pointed to log in.
 */
export default function GetStarted({
  t,
  registerHref,
  loginHref,
}: {
  t: Dictionary["start"];
  /** the "Request access" page in this language */
  registerHref: string;
  /** the login page in this language */
  loginHref: string;
}) {
  return (
    <Reveal className="mt-14 lg:mt-20">
      <div id="get-started" className="gs">
        <div aria-hidden className="gs-glow" />

        <div>
          <p className="eyebrow text-sun">{t.eyebrow}</p>
          <h2 className="display mt-4 text-[clamp(1.9rem,2.8vw,2.6rem)] text-white">{t.title}</h2>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a href={registerHref} className="btn btn-sun h-[54px] px-7 text-[16px]">
              {t.cta}
              <ArrowRight size={18} />
            </a>
            <p className="text-[15px] text-white/65">
              {t.haveAccount}{" "}
              <a href={loginHref} className="gs-login">
                {t.login}
              </a>
            </p>
          </div>
        </div>

        <ol className="gs-steps">
          {t.steps.map((step, index) => (
            <li key={step.title} className="gs-step" data-first={index === 0 || undefined}>
              <span aria-hidden className="gs-number">
                {index + 1}
              </span>
              <h3 className="gs-step-title">{step.title}</h3>
              <p className="gs-step-body">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </Reveal>
  );
}
