import type { Dictionary } from "@/i18n/dictionaries/en";
import GlobeCanvas from "./globe/GlobeCanvas";
import HeroWaves from "./HeroWaves";
import { ArrowRight, DragArrows, People, Rosette } from "./Icons";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as React.CSSProperties;

const STAT_ICONS = [People, Rosette];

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
  next,
}: {
  t: Dictionary["hero"];
  /** the next wave, already in the page's language */
  next: { country: string; when: string };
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
          <a
            href="#waves"
            className="fade-up group inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/[0.06] py-1.5 pl-3.5 pr-3 text-[13px] font-semibold leading-snug text-white/85 transition-colors duration-300 hover:border-sun/60 hover:text-white"
            style={delay(0.1)}
          >
            <span className="pulse-dot shrink-0" />
            <span>
              {t.nextWave} · {next.country} · {next.when}
            </span>
            <ArrowRight
              size={14}
              className="shrink-0 text-sun transition-transform duration-500 group-hover:translate-x-1"
            />
          </a>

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
            <a href="#waves" className="btn btn-sun h-[54px] px-7 text-[16px]">
              {t.explore}
              <ArrowRight size={18} />
            </a>
            <a href="#cta" className="btn btn-ghost h-[54px] px-7 text-[16px]">
              {t.meeting}
            </a>
          </div>

          <dl
            className="fade-up mt-12 flex flex-wrap items-center gap-x-9 gap-y-5"
            style={delay(0.86)}
          >
            {t.stats.map(([first, second], index) => {
              const Icon = STAT_ICONS[index % STAT_ICONS.length];
              return (
                <div
                  key={first}
                  className="flex items-center gap-4 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:border-white/15 sm:[&:not(:first-child)]:pl-9"
                >
                  <Icon size={34} strokeWidth={1.6} className="shrink-0 text-sun" />
                  <div className="text-[16px] font-semibold leading-[1.3]">
                    <dt className="inline">{first}</dt>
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
        <GlobeCanvas className="absolute left-1/2 top-1/2 aspect-square w-[min(128vw,800px)] -translate-x-1/2 -translate-y-[52%] lg:left-[73%] lg:top-[51%] lg:w-[clamp(650px,62vw,980px)] lg:-translate-y-1/2" />
      </div>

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
