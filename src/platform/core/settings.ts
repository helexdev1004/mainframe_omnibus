import { DEFAULT_TERMS } from "./pricing";
import type { Sql } from "./sql";
import type { Settings } from "./types";

// Settings an admin can change. The prices are the defaults for NEW waves: a
// wave keeps the price terms it was created with. The meeting settings say
// when visitors can book a meeting (see ./meetingSlots.ts).

export const DEFAULT_SETTINGS: Settings = {
  basePriceCents: DEFAULT_TERMS.standard.basePriceCents,
  includedQuestions: DEFAULT_TERMS.standard.includedQuestions,
  extraPriceCents: DEFAULT_TERMS.standard.extraPriceCents,
  freeQuestions: DEFAULT_TERMS.free.includedQuestions,
  sampleSize: 1000,
  notifyEmails: "",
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

const TEXTS = ["notifyEmails", "meetingLink", "meetingDays", "meetingHours", "meetingClosedDates"] as const;

export async function getSettings(sql: Sql): Promise<Settings> {
  const rows = await sql.all<{ key: string; value: string }>(`select key, value from settings`);
  const stored = new Map(rows.map((row) => [row.key, row.value]));
  const settings = { ...DEFAULT_SETTINGS };
  for (const key of NUMBERS) {
    const value = Number(stored.get(key));
    if (stored.has(key) && Number.isInteger(value)) settings[key] = value;
  }
  for (const key of TEXTS) settings[key] = stored.get(key) ?? DEFAULT_SETTINGS[key];
  return settings;
}

export async function saveSettings(sql: Sql, settings: Settings) {
  for (const [key, value] of Object.entries(settings)) {
    await sql.run(
      `insert into settings (key, value) values (?, ?)
       on conflict (key) do update set value = excluded.value`,
      [key, String(value)],
    );
  }
}

/**
 * The price terms a new wave of this type starts with. A free wave's first
 * questions cost nothing; those after them cost the usual extra price.
 */
export function termsFor(type: "free" | "standard", settings: Settings) {
  return type === "free"
    ? {
        basePriceCents: 0,
        includedQuestions: settings.freeQuestions,
        extraPriceCents: settings.extraPriceCents,
        maxQuestions: null,
      }
    : {
        basePriceCents: settings.basePriceCents,
        includedQuestions: settings.includedQuestions,
        extraPriceCents: settings.extraPriceCents,
        maxQuestions: null,
      };
}
