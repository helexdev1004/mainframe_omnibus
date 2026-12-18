import { DEFAULT_TERMS } from "./pricing";
import type { Sql } from "./sql";
import type { Settings, TeamEmails } from "./types";

export const TEAM_EMAILS: readonly TeamEmails[] = ["weekdays", "everyDay", "instant", "off"];
export const isTeamEmails = (value: unknown): value is TeamEmails => TEAM_EMAILS.includes(value as TeamEmails);

// Settings an admin can change. The prices are the defaults for NEW waves: a
// wave keeps the price terms it was created with. The meeting settings say
// when visitors can book a meeting (see ./meetingSlots.ts).

/**
 * Base prices that differ by market, in cents (the client's cost sheet,
 * December 2026; only the first rows had reached us). A market not listed
 * here costs `basePriceCents`.
 */
export const DEFAULT_MARKET_PRICES: Record<string, number> = {
  at: 53_000,
  be: 53_000,
  bg: 47_000,
  hr: 53_000,
  cz: 47_000,
  dk: 53_000,
  ee: 80_500,
};

export const DEFAULT_SETTINGS: Settings = {
  basePriceCents: DEFAULT_TERMS.standard.basePriceCents,
  marketPrices: DEFAULT_MARKET_PRICES,
  includedQuestions: DEFAULT_TERMS.standard.includedQuestions,
  extraPriceCents: DEFAULT_TERMS.standard.extraPriceCents,
  freeQuestions: DEFAULT_TERMS.free.includedQuestions,
  sampleSize: 1000,
  notifyEmails: "",
  // Ray, December 2026: one email an hour at most, in working hours, listing
  // what is unread, rather than an email for everything that happens
  teamEmails: "weekdays",
  // Ray, December 2026: the team's inbox gets a copy of what clients are sent
  bccEmail: "omnibus@mainframemr.com",
  weeklyEmail: true,
  // Ray's Cal.com page: visitors book a 30-minute Teams call there
  meetingLink: "https://cal.com/raycho-garnenkov/30min",
  meetingDays: "1,2,3,4,5",
  meetingHours: "09:00-12:00, 13:00-17:00",
  meetingMinutes: 30,
  meetingNoticeHours: 24,
  meetingWeeksAhead: 6,
  meetingClosedDates: "",
};

const NUMBERS = [
  "basePriceCents",
  "includedQuestions",
  "extraPriceCents",
  "freeQuestions",
  "sampleSize",
  "meetingMinutes",
  "meetingNoticeHours",
  "meetingWeeksAhead",
] as const;

const TEXTS = [
  "notifyEmails",
  "bccEmail",
  "meetingLink",
  "meetingDays",
  "meetingHours",
  "meetingClosedDates",
] as const;

export async function getSettings(sql: Sql): Promise<Settings> {
  const rows = await sql.all<{ key: string; value: string }>(`select key, value from settings`);
  const stored = new Map(rows.map((row) => [row.key, row.value]));
  const settings = { ...DEFAULT_SETTINGS };
  for (const key of NUMBERS) {
    const value = Number(stored.get(key));
    if (stored.has(key) && Number.isInteger(value)) settings[key] = value;
  }
  for (const key of TEXTS) settings[key] = stored.get(key) ?? DEFAULT_SETTINGS[key];
  if (stored.has("weeklyEmail")) settings.weeklyEmail = stored.get("weeklyEmail") !== "false";
  const teamEmails = stored.get("teamEmails");
  if (isTeamEmails(teamEmails)) settings.teamEmails = teamEmails;
  const prices = stored.get("marketPrices");
  if (prices) settings.marketPrices = readPrices(prices) ?? DEFAULT_SETTINGS.marketPrices;
  return settings;
}

/** The stored base prices by market: { "at": 53000, … }; null if unreadable. */
function readPrices(json: string): Record<string, number> | null {
  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
    return Object.fromEntries(
      Object.entries(parsed).filter(([, cents]) => Number.isInteger(cents) && (cents as number) >= 0),
    ) as Record<string, number>;
  } catch {
    return null;
  }
}

export async function saveSettings(sql: Sql, settings: Settings) {
  for (const [key, value] of Object.entries(settings)) {
    await sql.run(
      `insert into settings (key, value) values (?, ?)
       on conflict (key) do update set value = excluded.value`,
      [key, typeof value === "object" ? JSON.stringify(value) : String(value)],
    );
  }
}

/** A market's base price for a standard wave. */
export const basePriceFor = (market: string, settings: Settings) =>
  settings.marketPrices[market] ?? settings.basePriceCents;

/**
 * The price terms a new wave of this type starts with, in `market`. A free
 * wave's first questions cost nothing; those after them cost the usual extra
 * price. A standard wave's base price depends on the market.
 */
export function termsFor(type: "free" | "standard", settings: Settings, market: string) {
  return type === "free"
    ? {
        basePriceCents: 0,
        includedQuestions: settings.freeQuestions,
        extraPriceCents: settings.extraPriceCents,
        maxQuestions: null,
      }
    : {
        basePriceCents: basePriceFor(market, settings),
        includedQuestions: settings.includedQuestions,
        extraPriceCents: settings.extraPriceCents,
        maxQuestions: null,
      };
}
