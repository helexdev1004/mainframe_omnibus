"use client";

import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { languageList } from "@/platform/core/markets";
import type { Phase, Wave } from "@/platform/core/types";
import { longDate, monthYear, shortDate, weekdayName } from "@/platform/format";
import Flag from "../Flag";
import { Check } from "../Icons";
import { priceLine } from "../waves-view";
import { PhaseChip, TypeChip } from "./ui";

// How a wave is shown on the platform's screens: its four dates, as a
// timeline or as a row in a list.

type Timings = Dictionary["timings"];

const DATES = [
  ["questionsDue", "questionsDue"],
  ["fieldworkStart", "fieldworkStart"],
  ["fieldworkEnd", "fieldworkEnd"],
  ["deliveryDate", "delivery"],
] as const satisfies readonly (readonly [keyof Wave, keyof Timings])[];

// how many of the four dates are behind us in each phase
const PASSED: Record<Phase, number> = { open: 0, closed: 1, field: 2, processing: 3, delivered: 4 };

/** The four dates, top to bottom, with the ones already passed ticked off. */
export function WaveTimeline({ wave, t, locale }: { wave: Wave; t: Timings; locale: string }) {
  const passed = PASSED[wave.phase];
  return (
    <ol className="pf-timeline">
      {DATES.map(([field, label], index) => {
        const state = index < passed ? "done" : index === passed ? "next" : "todo";
        return (
          <li key={field} data-state={state}>
            <span className="pf-timeline-dot" aria-hidden>
              {state === "done" && <Check size={12} strokeWidth={3.4} />}
            </span>
            <div>
              <p className="pf-timeline-label">{t[label]}</p>
              <p className="pf-timeline-date">
                {weekdayName(wave[field], locale)} {longDate(wave[field], locale)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** "German", "Dutch and French" – the language questions must be written in. */
export const waveLanguage = (wave: Wave, locale: string) => languageList(wave.languages, locale);

export type WaveRowCopy = Pick<Dictionary, "timings" | "phases" | "price" | "waves" | "schedule">;

/**
 * A wave as a row: where and when, its four dates, its price, and whatever
 * the page wants to offer for it (`children`: a button, a status).
 */
export function WaveRow({
  wave,
  name,
  locale,
  t,
  price,
  note,
  children,
}: {
  wave: Wave;
  /** the market's name in this language */
  name: string;
  locale: string;
  t: WaveRowCopy;
  /** the line in place of the price, e.g. "Questions: 2" for a wave the team booked */
  price?: string;
  /** lines under the price, e.g. "Team total: 565.00 €" */
  note?: string | (string | null)[];
  children?: React.ReactNode;
}) {
  const open = wave.phase === "open";
  return (
    <article className="pf-wave" data-dim={!open || undefined}>
      <span className="wave-coin">
        <Flag code={wave.market} size={42} />
      </span>
      <div className="min-w-0">
        <h3 className="pf-wave-name">
          {name}
          <TypeChip type={wave.type} t={t.waves} />
          {!open && <PhaseChip phase={wave.phase} t={t.phases} />}
        </h3>
        <p className="pf-wave-sub">
          {monthYear(wave.fieldworkStart, locale)} ·{" "}
          {fill(t.schedule.language, { language: waveLanguage(wave, locale) })}
        </p>
      </div>

      <dl className="pf-wave-dates">
        {DATES.map(([field, label]) => (
          <div
            key={field}
            className="pf-wave-date"
            // the date a client has to act by stands out while it is ahead
            data-key={(open && field === "questionsDue") || undefined}
          >
            <dt>{t.timings[label]}</dt>
            <dd>{shortDate(wave[field], locale)}</dd>
          </div>
        ))}
      </dl>

      <div className="pf-wave-end">
        <p className="pf-wave-price">
          {price ?? priceLine(wave, t.price, locale)}
          {[note ?? []].flat().map((line) => line && <small key={line}>{line}</small>)}
        </p>
        {children}
      </div>
    </article>
  );
}

/** Waves grouped by the month their fieldwork starts in, in date order. */
export function byMonth<T extends { fieldworkStart: string }>(waves: T[]) {
  const months = new Map<string, T[]>();
  for (const wave of [...waves].sort((a, b) => a.fieldworkStart.localeCompare(b.fieldworkStart))) {
    const key = wave.fieldworkStart.slice(0, 7);
    months.set(key, [...(months.get(key) ?? []), wave]);
  }
  return [...months.entries()];
}

/** The heading of a month in a list of waves. */
export function MonthHeading({ month, locale }: { month: string; locale: string }) {
  const name = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(
    new Date(`${month}-15T00:00:00Z`),
  );
  return (
    <header className="pf-month" id={`m-${month}`}>
      <span className="pf-month-name">{name.charAt(0).toLocaleUpperCase(locale) + name.slice(1)}</span>
      <span className="pf-month-year">{month.slice(0, 4)}</span>
      <span className="pf-month-line" />
    </header>
  );
}

/** The market and type filters above a list of waves, and the waves that pass them. */
export function filterWaves<T extends Wave>(waves: T[], market: string, type: string) {
  return waves.filter(
    (wave) => (!market || wave.market === market) && (!type || wave.type === type),
  );
}

export function WaveFilters({
  waves,
  names,
  locale,
  t,
  market,
  type,
  onMarket,
  onType,
  shown,
  extra,
}: {
  /** the unfiltered list: its markets are the ones offered */
  waves: Wave[];
  names: Record<string, string>;
  locale: string;
  t: Pick<Dictionary, "schedule" | "waves">;
  market: string;
  type: string;
  onMarket: (code: string) => void;
  onType: (type: string) => void;
  /** how many waves pass the filters */
  shown: number;
  /** at the row's end, e.g. the list / calendar switch */
  extra?: React.ReactNode;
}) {
  const collator = new Intl.Collator(locale);
  const markets = [...new Set(waves.map((wave) => wave.market))].sort((a, b) =>
    collator.compare(names[a] ?? a, names[b] ?? b),
  );
  return (
    <div className="pf-filters pf-compact">
      <label className="pf-filter">
        <span>{t.schedule.market}</span>
        <select className="field-select" value={market} onChange={(event) => onMarket(event.target.value)}>
          <option value="">{t.schedule.allMarkets}</option>
          {markets.map((code) => (
            <option key={code} value={code}>
              {names[code] ?? code.toUpperCase()}
            </option>
          ))}
        </select>
      </label>
      <label className="pf-filter">
        <span>{t.schedule.type}</span>
        <select className="field-select" value={type} onChange={(event) => onType(event.target.value)}>
          <option value="">{t.schedule.allTypes}</option>
          <option value="standard">{t.waves.standard}</option>
          <option value="free">{t.waves.free}</option>
        </select>
      </label>
      <p className="pf-filters-end" role="status">
        {fill(t.schedule.shown, { count: String(shown) })}
        {(market || type) && (
          <button
            type="button"
            className="pf-text-btn"
            onClick={() => {
              onMarket("");
              onType("");
            }}
          >
            {t.schedule.clear}
          </button>
        )}
      </p>
      {extra}
    </div>
  );
}
