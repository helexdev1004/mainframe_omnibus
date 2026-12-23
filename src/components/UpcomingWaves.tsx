"use client";

import { useMemo, useState } from "react";
import shapes from "@/data/market-shapes.json";
import { fill } from "@/i18n/fill";
import type { Dictionary } from "@/i18n";
import { useAccountNote, useTeamBookings } from "@/platform/client/account";
import { usePublicWaves } from "@/platform/client/publicWaves";
import type { BookingSummary } from "@/platform/core/types";
import Flag from "./Flag";
import { ArrowRight, Check, Euro, People, Rosette } from "./Icons";
import BookPrompt from "./platform/BookPrompt";
import { Calendar, Plus } from "./platform/icons";
import Reveal from "./Reveal";
import { bookedNotes, bookedShort, toMonthViews, type MonthView, type WaveView } from "./waves-view";

/* ------------------------------------------------------------------ */
/* The homepage's schedule: the next months' waves, from the platform. */
/*                                                                     */
/* `initial` is what the static page is built with; the live schedule  */
/* replaces it once loaded. A month shows its first six waves and ends */
/* with a link to the rest, so the list never reads as complete.       */
/* ------------------------------------------------------------------ */

type Copy = Pick<Dictionary, "waves" | "price" | "wavesLive" | "bookPrompt" | "common"> & {
  /** a wave the visitor's team has booked */
  team: Pick<
    Dictionary["portal"]["card"],
    "booked" | "questions" | "includedLeft" | "freeLeft" | "extraEach" | "includedThen" | "freeThen" | "addQuestions"
  >;
  /** "Request a wave", for a market with no wave */
  request: Pick<Dictionary["portal"]["request"], "title" | "body">;
};

export type WaveLinks = {
  schedule: string;
  portal: string;
  login: string;
  register: string;
};

const MONTHS_SHOWN = 3;
/** A month's first waves, the large card among them; the rest are behind its "More markets" link. */
const WAVES_PER_MONTH = 6;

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
  team: Copy["team"];
  /** the visitor's team's booking of this wave, if it has one */
  booking: BookingSummary | undefined;
  locale: string;
  href: string;
  onBook: (event: React.MouseEvent, wave: WaveView) => void;
};

/**
 * For a wave the team has booked: "Questions: 2", and what more questions cost
 * (how many the price still includes, then the price of each one), as lines
 * for the large card and in one short line for a small one.
 */
function bookedLines(booking: BookingSummary, team: Copy["team"], locale: string) {
  return {
    questions: fill(team.questions, { count: String(booking.questions) }),
    notes: bookedNotes(booking, booking.wave, team, locale),
    short: bookedShort(booking, booking.wave, team, locale),
  };
}

/** The next wave: a dark card led by the country's dot map. */
function FeaturedWave({ wave, t, team, booking, locale, href, onBook }: CardProps) {
  const booked = booking && bookedLines(booking, team, locale);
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
        {booked ? (
          <>
            <p className="wave-booked">
              <Check size={14} strokeWidth={3} />
              {team.booked}
            </p>
            <p className="wave-price mt-2.5">{booked.questions}</p>
          </>
        ) : (
          <p className="wave-price">{wave.price}</p>
        )}
        <div className="wave-feature-facts mt-2.5">
          <p className="wave-fact">
            <Calendar size={16} strokeWidth={1.9} />
            {wave.deadline}
          </p>
          {booked ? (
            booked.notes.map((line, index) => (
              <p key={line} className="wave-fact">
                {index === booked.notes.length - 1 && booking.extraPriceCents > 0 ? (
                  <Euro size={16} strokeWidth={1.9} />
                ) : (
                  <Plus size={16} strokeWidth={2.2} />
                )}
                {line}
              </p>
            ))
          ) : (
            <>
              <p className="wave-fact">
                <People size={16} strokeWidth={1.9} />
                {t.interviews}
              </p>
              <p className="wave-fact">
                <Rosette size={16} strokeWidth={1.9} />
                {t.representative}
              </p>
            </>
          )}
        </div>
      </div>

      <a
        href={href}
        onClick={(event) => onBook(event, wave)}
        aria-label={booked ? `${team.addQuestions}: ${wave.country}, ${wave.when}` : bookLabel(wave, t)}
        className="btn btn-sun h-12 w-full text-[15.5px]"
      >
        {booked ? team.addQuestions : t.book}
        <ArrowRight size={18} />
      </a>
    </article>
  );
}

/** Any other wave: a compact card, so a month can hold several. */
function WaveCard({ wave, t, team, booking, locale, href, onBook }: CardProps) {
  const booked = booking && bookedLines(booking, team, locale);
  return (
    <article className="wave-card wave-row" data-next={booked?.short ? "" : undefined}>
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
      {booked ? (
        // (the two wrap as wholes: "Questions: 1" never breaks after its colon)
        <p className="wave-price wave-fact-rep wave-booked-line">
          <span className="wave-booked-mark">{team.booked}</span>
          <span>{booked.questions}</span>
        </p>
      ) : (
        <p className="wave-price wave-fact-rep">{wave.price}</p>
      )}
      {/* what more questions cost, in short: "1 more included, then 95.00 € each" */}
      {booked?.short && (
        <p className="wave-fact wave-fact-next">
          <Plus size={15} strokeWidth={2.2} />
          {booked.short}
        </p>
      )}
      <p className="wave-fact wave-fact-n">
        <Calendar size={15} strokeWidth={1.9} />
        {wave.deadline}
      </p>
      <a
        href={href}
        onClick={(event) => onBook(event, wave)}
        aria-label={booked ? `${team.addQuestions}: ${wave.country}, ${wave.when}` : bookLabel(wave, t)}
        className="btn btn-sun wave-book"
      >
        {booked ? team.addQuestions : t.book}
        <ArrowRight size={15} />
      </a>
    </article>
  );
}

/** "Request a wave": the market the visitor needs has no wave. */
function RequestLink({ href, t }: { href: string; t: Copy["request"] }) {
  return (
    <a href={href} className="wave-more" data-tone="request">
      <span aria-hidden className="wave-more-plus">
        +
      </span>
      <span>
        {t.title}
        <small>{t.body}</small>
      </span>
      <ArrowRight size={17} />
    </a>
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
  // a logged-in client sees which waves their team has booked
  const note = useAccountNote();
  const team = useTeamBookings(note);
  // the portal's "Book a wave", with the request form open (via the login page if need be)
  const requestHref = `${links.portal}?view=waves&request=1`;

  const live = useMemo(
    () => (data ? toMonthViews(data.waves, locale, names, t) : null),
    [data, locale, names, t],
  );
  const months = (live ?? initial)?.slice(0, MONTHS_SHOWN) ?? null;

  // Booking needs an account: a visitor who is not logged in is told so.
  const onBook = (event: React.MouseEvent, wave: WaveView) => {
    if (note) return; // logged in: the link leads to the wave in the portal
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
          <div className="mt-12 grid max-w-[520px] gap-5">
            <p className="pf-empty">{t.wavesLive.empty}</p>
            <RequestLink href={requestHref} t={t.request} />
          </div>
        )}

        {/* one column per month, read left to right */}
        {months !== null && months.length > 0 && (
          <div className="mt-12 grid gap-12 lg:mt-14 min-[1180px]:grid-cols-3 min-[1180px]:gap-7">
            {months.map((group, index) => {
              // (the first month leads with the large card)
              const shown = group.waves.slice(0, WAVES_PER_MONTH);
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
                            team={t.team}
                            booking={team.get(wave.id)}
                            locale={locale}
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

                    {/* the market they need has no wave: they can ask for one */}
                    {index === 0 && (
                      <li className="wave-request-slot">
                        <RequestLink href={requestHref} t={t.request} />
                      </li>
                    )}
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
