import { addDays, monthStart, phaseOf, weekday } from "./dates";
import { marketLanguages } from "./markets";
import { DEFAULT_SETTINGS, termsFor } from "./settings";
import type { Wave, WaveType } from "./types";

/* ------------------------------------------------------------------ */
/* The demonstration schedule                                          */
/*                                                                     */
/* A plausible calendar that is always in the future: seven waves a    */
/* month, each starting on a Monday, plus one wave in field right now. */
/* It is a pure function of the date, so the demo's pages can show it  */
/* without starting a database (see ../demo/public.ts), and the demo   */
/* database is filled with exactly the same waves (./seed.ts).         */
/* ------------------------------------------------------------------ */

// each month adds one market from outside Europe, as the omnibus now runs there too
const ROTATION: [string, WaveType][][] = [
  [["fr", "free"], ["de", "standard"], ["gb", "standard"], ["at", "standard"], ["be", "standard"], ["dk", "free"], ["us", "standard"]],
  [["cz", "free"], ["es", "standard"], ["sk", "free"], ["hr", "standard"], ["pt", "standard"], ["hu", "standard"], ["br", "standard"]],
  [["it", "free"], ["pl", "free"], ["nl", "standard"], ["se", "standard"], ["ch", "standard"], ["ro", "standard"], ["jp", "standard"]],
  [["tr", "standard"], ["gr", "free"], ["ie", "standard"], ["fi", "standard"], ["no", "standard"], ["bg", "free"], ["au", "standard"]],
  [["lt", "free"], ["lv", "standard"], ["ee", "standard"], ["si", "free"], ["rs", "standard"], ["de", "standard"], ["mx", "standard"]],
];

const FIELDWORK_DAYS = 9; // Monday to the Wednesday of the following week

/** The Mondays of the month that starts on `first`. */
function mondays(first: string) {
  const days: string[] = [];
  let day = addDays(first, (8 - weekday(first)) % 7);
  while (day.slice(0, 7) === first.slice(0, 7)) {
    days.push(day);
    day = addDays(day, 7);
  }
  return days;
}

function wave(
  id: string,
  market: string,
  type: WaveType,
  dates: Pick<Wave, "questionsDue" | "fieldworkStart" | "fieldworkEnd" | "deliveryDate">,
  today: string,
): Wave {
  return {
    id,
    market,
    type,
    status: "published",
    ...dates,
    sampleSize: DEFAULT_SETTINGS.sampleSize,
    ...termsFor(type, DEFAULT_SETTINGS, market),
    languages: marketLanguages(market),
    notes: "",
    phase: phaseOf(dates, today),
  };
}

/** The demo waves of the month `offset` months after today's. */
export function demoMonth(today: string, offset: number): Wave[] {
  const first = monthStart(today, offset);
  const starts = mondays(first);
  // which set of markets: a different one each month, repeating over the year
  const index = Number(first.slice(0, 4)) * 12 + Number(first.slice(5, 7)) - 1;

  return ROTATION[index % ROTATION.length].map(([market, type], position) => {
    // spread the month's waves over its Mondays, the later ones first: early
    // in a month there is then always something open for booking
    const fieldworkStart = starts[starts.length - 1 - (position % starts.length)];
    return wave(
      `demo-${first.slice(0, 7)}-${market}`,
      market,
      type,
      {
        questionsDue: addDays(fieldworkStart, -7),
        fieldworkStart,
        fieldworkEnd: addDays(fieldworkStart, FIELDWORK_DAYS),
        deliveryDate: addDays(fieldworkStart, FIELDWORK_DAYS + 7),
      },
      today,
    );
  });
}

/** The demo calendar from this month on. */
export const demoSchedule = (today: string, months = 4) =>
  Array.from({ length: months }, (_, offset) => demoMonth(today, offset))
    .flat()
    .sort((a, b) => a.fieldworkStart.localeCompare(b.fieldworkStart) || a.market.localeCompare(b.market));

/** A wave in France that is in field right now: it started on Monday of last week. */
export function demoInField(today: string): Wave {
  const startedOn = addDays(today, -((weekday(today) + 6) % 7) - 7);
  return wave(
    "demo-in-field",
    "fr",
    "standard",
    {
      questionsDue: addDays(startedOn, -7),
      fieldworkStart: startedOn,
      fieldworkEnd: addDays(startedOn, 13),
      deliveryDate: addDays(startedOn, 20),
    },
    today,
  );
}

/** Every wave of a fresh demo, in date order. */
export const demoWaves = (today: string) =>
  [...demoSchedule(today), demoInField(today)].sort(
    (a, b) => a.fieldworkStart.localeCompare(b.fieldworkStart) || a.market.localeCompare(b.market),
  );
