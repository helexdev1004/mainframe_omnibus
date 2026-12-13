import { DEFAULT_TERMS } from "./pricing";
import type { Sql } from "./sql";
import type { Settings } from "./types";

// Settings an admin can change. They are the defaults for NEW waves: a wave
// keeps the price terms it was created with.

export const DEFAULT_SETTINGS: Settings = {
  basePriceCents: DEFAULT_TERMS.standard.basePriceCents,
  includedQuestions: DEFAULT_TERMS.standard.includedQuestions,
  extraPriceCents: DEFAULT_TERMS.standard.extraPriceCents,
  freeMaxQuestions: DEFAULT_TERMS.free.maxQuestions,
  sampleSize: 1000,
  notifyEmails: "",
};

const NUMBERS = [
  "basePriceCents",
  "includedQuestions",
  "extraPriceCents",
  "freeMaxQuestions",
  "sampleSize",
] as const;

export async function getSettings(sql: Sql): Promise<Settings> {
  const rows = await sql.all<{ key: string; value: string }>(`select key, value from settings`);
  const stored = new Map(rows.map((row) => [row.key, row.value]));
  const settings = { ...DEFAULT_SETTINGS };
  for (const key of NUMBERS) {
    const value = Number(stored.get(key));
    if (stored.has(key) && Number.isInteger(value)) settings[key] = value;
  }
  settings.notifyEmails = stored.get("notifyEmails") ?? DEFAULT_SETTINGS.notifyEmails;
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

/** The price terms a new wave of this type starts with. */
export function termsFor(type: "free" | "standard", settings: Settings) {
  return type === "free"
    ? {
        basePriceCents: 0,
        includedQuestions: settings.freeMaxQuestions,
        extraPriceCents: 0,
        maxQuestions: settings.freeMaxQuestions,
      }
    : {
        basePriceCents: settings.basePriceCents,
        includedQuestions: settings.includedQuestions,
        extraPriceCents: settings.extraPriceCents,
        maxQuestions: null,
      };
}
