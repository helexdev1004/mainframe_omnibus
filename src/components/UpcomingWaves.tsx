"use client";

import { useMemo, useState } from "react";
import shapes from "@/data/market-shapes.json";
import { fill } from "@/i18n/fill";
import type { Dictionary } from "@/i18n";
import { readAccount } from "@/platform/client/api";
import { usePublicWaves } from "@/platform/client/publicWaves";
import Flag from "./Flag";
import { ArrowRight, People, Rosette } from "./Icons";
import BookPrompt from "./platform/BookPrompt";
import { Calendar } from "./platform/icons";
import Reveal from "./Reveal";
import { toMonthViews, type MonthView, type WaveView } from "./waves-view";

/* ------------------------------------------------------------------ */
/* The homepage's schedule: the next months' waves, from the platform. */
/*                                                                     */
/* `initial` is what the static page is built with; the live schedule  */
/* replaces it once loaded. A month shows a selection of its waves and */
/* ends with a link to the rest, so the list never reads as complete.  */
/* ------------------------------------------------------------------ */

type Copy = Pick<Dictionary, "waves" | "price" | "wavesLive" | "bookPrompt" | "common">;

export type WaveLinks = {
  schedule: string;
  portal: string;
  login: string;
  register: string;
};

const MONTHS_SHOWN = 3;
const WAVES_PER_MONTH = 4;

const typeLabel = (wave: WaveView, t: Copy["waves"]) => (wave.type === "free" ? t.free : t.standard);

/** Reads the same in every language, with no need to inflect the country's name. */
const bookLabel = (wave: WaveView, t: Copy["waves"]) => `${t.book}: ${wave.country}, ${wave.when}`;

type Shape = { rows: string[]; capital: { x: number; y: number } };

/** A market's own dot grid, built by scripts/generate-geo.mjs. */
function countryShape(code: string) {
  const shape = (shapes as Record<string, Shape>)[code];
  if (!shape) return null;
  const cells: [number, number][] = [];
  shape.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === "#") cells.push([x, y]);
  });
  return { cells, width: shape.rows[0].length, height: shape.rows.length, capital: shape.capital };
}

/**
 * A country drawn in the site's dot-matrix language. Each dot gets a darker
 * copy just below it, which reads as a raised stud; the capital is marked.
 * Vector, so it is sharp at any size. Every shape is about the same number
 * of cells across, so the dots are the same size from card to card.
 */
function CountryDots({ code, tone }: { code: string; tone: "ink" | "sun" }) {
  const shape = useMemo(() => countryShape(code), [code]);
  if (!shape) return null;
  const dot = tone === "sun" ? "#ffe500" : "#1b1b1b";
  const under = tone === "sun" ? "#7a6700" : "rgb(27 27 27 / 0.22)";

  return (
    <svg
      // the margin leaves room for the ring around a capital on the border
      viewBox={`-2 -2 ${shape.width + 4} ${shape.height + 4.4}`}
      className="wave-dots"
      aria-hidden
    >
      <g fill={under}>
        {shape.cells.map(([x, y]) => (
          <circle key={`${x},${y}`} cx={x + 0.6} cy={y + 0.82} r={0.36} />
        ))}
      </g>
      <g fill={dot}>
        {shape.cells.map(([x, y]) => (
          <circle key={`${x},${y}`} cx={x + 0.5} cy={y + 0.5} r={0.36} />
        ))}
      </g>
      {shape.capital && (
        <g>
          <circle
            cx={shape.capital.x}
            cy={shape.capital.y}
            r={2.1}
            fill={tone === "sun" ? "rgb(255 255 255 / 0.2)" : "rgb(255 229 0 / 0.55)"}
          />
          <circle
            cx={shape.capital.x}
            cy={shape.capital.y}
            r={0.9}
            fill={tone === "sun" ? "#fff" : "#ffe500"}
            stroke={tone === "sun" ? "none" : "#141414"}
            strokeWidth={0.3}
          />
        </g>
      )}
    </svg>
  );
}

type CardProps = {
  wave: WaveView;
  t: Copy["waves"];
  href: string;
  onBook: (event: React.MouseEvent, wave: WaveView) => void;
};

/** The next wave: a dark card led by the country's dot map. */
function FeaturedWave({ wave, t, href, onBook }: CardProps) {
  return (
    <article className="wave-card wave-card-featured">
      <div className="flex items-center justify-between">
        <p className="wave-label">{t.nextWave}</p>
        <span className="wave-type" data-type={wave.type}>
          {typeLabel(wave, t)}
        </span>
      </div>

      <div className="wave-feature-body">
        <div className="wave-feature-map">
          <CountryDots code={wave.code} tone="sun" />
        </div>
        <div className="min-w-0">
          <span className="wave-coin">
            <Flag code={wave.code} size={46} />
          </span>
          <h3 className="wave-feature-name">{wave.country}</h3>
          <p className="mt-1.5 text-[14px] font-semibold text-white/60">{wave.when}</p>
        </div>
      </div>

      <div>
        <p className="wave-price">{wave.price}</p>
        <div className="wave-feature-facts mt-2.5">
          <p className="wave-fact">
            <Calendar size={16} strokeWidth={1.9} />
            {wave.deadline}
          </p>
          <p className="wave-fact">
            <People size={16} strokeWidth={1.9} />
            {t.interviews}
          </p>
          <p className="wave-fact">
            <Rosette size={16} strokeWidth={1.9} />
            {t.representative}
          </p>
        </div>
      </div>

      <a
        href={href}
        onClick={(event) => onBook(event, wave)}
        aria-label={bookLabel(wave, t)}
        className="btn btn-sun h-12 w-full text-[15.5px]"
      >
        {t.book}
        <ArrowRight size={18} />
      </a>
    </article>
  );
}

/** Any other wave: a compact card, so a month can hold several. */
function WaveCard({ wave, t, href, onBook }: CardProps) {
  return (
    <article className="wave-card wave-row">
      <div className="wave-thumb">
        <CountryDots code={wave.code} tone="ink" />
        <span className="wave-coin wave-thumb-flag">
          <Flag code={wave.code} size={26} />
        </span>
      </div>
      <h3 className="wave-name">{wave.country}</h3>
      <span className="wave-type" data-type={wave.type}>
        {typeLabel(wave, t)}
      </span>
      <p className="wave-price wave-fact-rep">{wave.price}</p>
      <p className="wave-fact wave-fact-n">
        <Calendar size={15} strokeWidth={1.9} />
        {wave.deadline}
      </p>
      <a
        href={href}
        onClick={(event) => onBook(event, wave)}
        aria-label={bookLabel(wave, t)}
        className="btn btn-sun wave-book"
      >
        {t.book}
        <ArrowRight size={15} />
      </a>
    </article>
  );
}

/** Stand-ins while the schedule loads, sized like the real columns. */
function Placeholder() {
  return (
    <div className="mt-12 grid gap-7 lg:mt-14 min-[1180px]:grid-cols-3" aria-hidden>
      {[0, 1, 2].map((column) => (
        <div key={column} className="grid gap-4">
          <div className="pf-ghost h-8 w-40" />
          <div className="pf-ghost h-[108px]" />
          <div className="pf-ghost h-[108px]" />
          <div className="pf-ghost h-[108px]" />
        </div>
      ))}
    </div>
  );
}

export default function UpcomingWaves({
  locale,
  t,
  names,
  initial,
  links,
}: {
  locale: string;
  t: Copy;
  /** market names in this language, by market code */
  names: Record<string, string>;
  /** the schedule the static page is built with; null when only the live one will do */
  initial: MonthView[] | null;
  links: WaveLinks;
}) {
  const { data, failed } = usePublicWaves({ whenIdle: true });
  const [prompt, setPrompt] = useState<WaveView | null>(null);

  const live = useMemo(
    () => (data ? toMonthViews(data.waves, locale, names, t) : null),
    [data, locale, names, t],
  );
  const months = (live ?? initial)?.slice(0, MONTHS_SHOWN) ?? null;

  // Booking needs an account: a visitor who is not logged in is told so.
  const onBook = (event: React.MouseEvent, wave: WaveView) => {
    if (readAccount()) return; // logged in: the link leads to the wave in the portal
    event.preventDefault();
    setPrompt(wave);
  };

  return (
    <section
      id="waves"
      className="relative z-20 -mt-10 overflow-hidden rounded-t-[36px] bg-cream sm:rounded-t-[44px]"
    >
      <div aria-hidden className="waves-glow" />

      <div className="relative mx-auto max-w-[1320px] px-5 pb-20 pt-16 sm:px-8 sm:pt-20 lg:px-10 lg:pb-24 lg:pt-24">
        <Reveal className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)] lg:items-end lg:gap-16">
          <div>
            <span className="block h-1.5 w-9 rounded-full bg-sun" />
            <h2 className="display mt-6 text-[clamp(2.4rem,3.9vw,3.6rem)]">{t.waves.title}</h2>
          </div>
          <div>
            <p className="text-[17.5px] leading-[1.55] text-stone">{t.waves.intro}</p>
            <a
              href={links.schedule}
              className="group mt-5 inline-flex items-center gap-3 text-[16px] font-bold text-[#141414]"
            >
              <span className="border-b-2 border-[#141414] pb-0.5 transition-colors duration-300 group-hover:border-sun-deep">
                {t.waves.schedule}
              </span>
              <ArrowRight
                size={18}
                className="transition-transform duration-500 group-hover:translate-x-1.5"
              />
            </a>
          </div>
        </Reveal>

        {months === null && !failed && <Placeholder />}

        {months !== null && months.length === 0 && (
          <p className="pf-empty mt-12">{t.wavesLive.empty}</p>
        )}

        {/* one column per month, read left to right */}
        {months !== null && months.length > 0 && (
          <div className="mt-12 grid gap-12 lg:mt-14 min-[1180px]:grid-cols-3 min-[1180px]:gap-7">
            {months.map((group, index) => {
              // the first month leads with the large card, which takes the room of two
              const shown = group.waves.slice(0, index === 0 ? WAVES_PER_MONTH - 1 : WAVES_PER_MONTH);
              return (
                <Reveal key={group.key} delay={index * 0.1} className="waves-month">
                  <header className="waves-month-head" data-next={index === 0 || undefined}>
                    <span className="waves-month-dot" />
                    <span className="waves-month-name">{group.month}</span>
                    <span className="waves-month-year">{group.year}</span>
                    <span className="waves-month-line" />
                  </header>
                  <ul className="waves-month-list" data-lead={index === 0 || undefined}>
                    {shown.map((wave, position) => {
                      const featured = index === 0 && position === 0;
                      const Card = featured ? FeaturedWave : WaveCard;
                      return (
                        <li key={wave.id} className="wave-slot" data-featured={featured || undefined}>
                          <Card
                            wave={wave}
                            t={t.waves}
                            href={`${links.portal}?view=wave&id=${wave.id}`}
                            onBook={onBook}
                          />
                        </li>
                      );
                    })}

                    {/* the month goes on: what is shown is never the whole list */}
                    <li className="wave-more-slot">
                      <a href={`${links.schedule}#m-${group.key}`} className="wave-more">
                        <span aria-hidden className="wave-more-plus">
                          +
                        </span>
                        <span>
                          {fill(t.waves.more, { month: group.monthInText })}
                          <small>{t.waves.moreHint}</small>
                        </span>
                        <ArrowRight size={17} />
                      </a>
                    </li>
                  </ul>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>

      <BookPrompt
        wave={prompt}
        onClose={() => setPrompt(null)}
        t={t.bookPrompt}
        closeLabel={t.common.close}
        loginHref={links.login}
        registerHref={links.register}
      />
    </section>
  );
}
