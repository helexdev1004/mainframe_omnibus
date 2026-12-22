import type { Dictionary } from "@/i18n/dictionaries/en";
import { fill } from "@/i18n/fill";
import CountUp from "./CountUp";
import ForAccount from "./ForAccount";
import GlobeCanvas from "./globe/GlobeCanvas";
import HeroWaves from "./HeroWaves";
import { ArrowRight, DragArrows, Globe, People, Rosette } from "./Icons";
import IntroVideo from "./IntroVideo";
import NextWaveBadge from "./NextWaveBadge";
import OpenWaves from "./OpenWaves";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as React.CSSProperties;

const STAT_ICONS = [Globe, People, Rosette];

/**
 * The intro video's button. Hidden for now (Ray, December 18, 2026) until
 * the video's text is adjusted; set back to true to show it again.
 */
const SHOW_INTRO_VIDEO = false;

/** Where someone logged in goes instead of "Request access". */
export type SignedInLinks = {
  book: { label: string; href: string };
  admin: { label: string; href: string };
};

/**
 * On desktop each headline line stays on one line beside the globe, so the
 * type is scaled to the longest line: the English headline (20 characters)
 * is the reference that fits at full size. Four-line headlines are also
 * taken down a step so they do not tower over the rest of the copy.
 */
function headlineFit(lines: string[]) {
  const longest = Math.max(...lines.map((line) => line.length));
  const fit = Math.min(1, 20 / longest, lines.length > 3 ? 0.86 : 1);
  return Number(fit.toFixed(3));
}

export default function Hero({
  t,
  locale,
  names,
  next,
  meetingHref,
  registerHref,
  scheduleHref,
  waves,
  signedIn,
}: {
  t: Dictionary["hero"];
  /** the first button for someone logged in: "Book a wave", or the admin dashboard */
  signedIn: SignedInLinks;
  /** the "Book a meeting" page in this language */
  meetingHref: string;
  /** the "Request access" page in this language: a new client's first step */
  registerHref: string;
  /** the full omnibus schedule in this language */
  scheduleHref: string;
  /** the waves section's labels the hero's card shares */
  waves: Pick<Dictionary["waves"], "free" | "schedule">;
  locale: string;
  /** market names in this language, by market code */
  names: Record<string, string>;
  /** the next wave as known when the page was built, in the page's language */
  next: { country: string; when: string } | null;
}) {
  const lines = [
    ...t.headline.plain.map((text) => ({ text, accent: false })),
    ...t.headline.accent.map((text) => ({ text, accent: true })),
  ];
  const fit = headlineFit(lines.map((line) => line.text));

  return (
    <section
      id="top"
      className="hero-bg relative isolate overflow-hidden text-white lg:min-h-[clamp(760px,100svh,980px)]"
    >
      {/* Copy */}
      <div className="pointer-events-none relative z-10 mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10 lg:pb-28">
        <div className="pointer-events-auto max-w-[660px] pt-[132px] lg:pt-[clamp(150px,19svh,196px)]">
          <NextWaveBadge
            label={t.nextWave}
            bookBy={t.bookBy}
            locale={locale}
            names={names}
            initial={next}
            className="fade-up"
            style={delay(0.1)}
          />

          <h1 className="display hero-title mt-7" style={{ "--fit": fit } as React.CSSProperties}>
            {lines.map((line, index) => (
              <span key={line.text} className="line-mask">
                <span style={delay(0.15 + index * 0.12)}>
                  {line.accent ? <em className="text-sun">{line.text}</em> : line.text}
                </span>
              </span>
            ))}
          </h1>

          <p
            className="fade-up mt-7 max-w-[470px] text-[18px] leading-[1.5] text-white/80 sm:text-[19.5px]"
            style={delay(0.6)}
          >
            {t.intro}
          </p>

          <div className="fade-up mt-9 flex flex-wrap items-center gap-4" style={delay(0.72)}>
            {/* someone logged in has an account already: they book instead */}
            <ForAccount
              guest={
                <a href={registerHref} className="btn btn-sun h-[54px] px-7 text-[16px]">
                  {t.access}
                  <ArrowRight size={18} />
                </a>
              }
              client={
                <a href={signedIn.book.href} className="btn btn-sun h-[54px] px-7 text-[16px]">
                  {signedIn.book.label}
                  <ArrowRight size={18} />
                </a>
              }
              admin={
                <a href={signedIn.admin.href} className="btn btn-sun h-[54px] px-7 text-[16px]">
                  {signedIn.admin.label}
                  <ArrowRight size={18} />
                </a>
              }
            />
            <a href={meetingHref} className="btn btn-ghost h-[54px] px-7 text-[16px]">
              {t.meeting}
            </a>
            {SHOW_INTRO_VIDEO && <IntroVideo t={t.video} />}
          </div>

          {/* the numbers count up as the page opens */}
          <dl
            className="fade-up mt-12 flex flex-wrap items-center gap-x-7 gap-y-5"
            style={delay(0.86)}
          >
            {t.stats.map(([first, second], index) => {
              const Icon = STAT_ICONS[index % STAT_ICONS.length];
              return (
                <div
                  key={first}
                  className="flex items-center gap-3.5 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:border-white/15 sm:[&:not(:first-child)]:pl-7"
                >
                  <Icon size={30} strokeWidth={1.6} className="shrink-0 text-sun" />
                  <div className="text-[16px] font-semibold leading-[1.3]">
                    <dt className="inline tabular-nums">
                      <CountUp
                        text={fill(first, { markets: String(Object.keys(names).length) })}
                        delay={1}
                      />
                    </dt>
                    <dd className="block text-white/85">{second}</dd>
                  </div>
                </div>
              );
            })}
          </dl>
        </div>
      </div>

      {/* Globe: in flow on small screens, pinned right on desktop */}
      <div className="relative mt-8 h-[min(86vw,540px)] lg:absolute lg:inset-0 lg:mt-0 lg:h-auto">
        <GlobeCanvas
          names={names}
          className="absolute left-1/2 top-1/2 aspect-square w-[min(128vw,800px)] -translate-x-1/2 -translate-y-[52%] lg:left-[73%] lg:top-[51%] lg:w-[clamp(650px,62vw,980px)] lg:-translate-y-1/2"
        />
      </div>

      {/* wide screens: the waves open for booking, over the foot of the globe */}
      <OpenWaves
        title={t.openTitle}
        bookBy={t.bookBy}
        free={waves.free}
        more={t.openMore}
        all={waves.schedule}
        scheduleHref={scheduleHref}
        locale={locale}
        names={names}
        className="absolute bottom-[112px] right-10 z-10 hidden w-[340px] xl:block"
      />

      <p
        className="fade-up pointer-events-none absolute right-10 top-[112px] z-10 hidden items-center gap-2.5 text-[11.5px] font-bold uppercase tracking-[0.16em] text-white/40 lg:flex"
        style={delay(3.4)}
      >
        <DragArrows size={16} />
        {t.drag}
      </p>

      <HeroWaves />

      {/* room for the next section's rounded top to slide over */}
      <div className="h-24 lg:hidden" />
    </section>
  );
}
