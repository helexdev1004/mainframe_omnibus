// Sample wave schedule (the real one will come from the admin portal).
//
// Each month lists a SELECTION of its waves: waves can run in any market, so
// the page ends every month with a "more markets" link. The very first wave
// is the one presented as "next" in the hero and in the schedule.
//
// A wave is [market code, wave type]; codes are those in scripts/generate-geo.mjs.

export type WaveType = "Free" | "Standard";

export const SCHEDULE: { year: number; month: number; waves: [string, WaveType][] }[] = [
  {
    year: 2026,
    month: 12,
    waves: [
      ["fr", "Free"],
      ["de", "Standard"],
    ],
  },
  {
    year: 2027,
    month: 1,
    waves: [
      ["cz", "Free"],
      ["es", "Standard"],
      ["sk", "Free"],
      ["hr", "Standard"],
    ],
  },
  {
    year: 2027,
    month: 2,
    waves: [
      ["it", "Free"],
      ["pl", "Free"],
      ["nl", "Standard"],
      ["se", "Standard"],
    ],
  },
];
