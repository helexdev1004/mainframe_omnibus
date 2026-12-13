import { todayIn } from "../core/dates";
import { demoWaves } from "../core/demoSchedule";
import type { PublicWaves } from "../core/types";
import { DB_KEY } from "./keys";

// The public pages of the demo site (homepage, schedule) show the schedule.
// Until a visitor uses the demo – logs in, books, registers – their browser
// has no demo database, and the schedule is exactly the sample calendar,
// which can be worked out from the date alone. So it is, instead of
// downloading SQLite to build a database nobody asked for.

/** Whether this browser has started the demo. */
export function hasDemoData() {
  try {
    return localStorage.getItem(DB_KEY) !== null;
  } catch {
    return false;
  }
}

/** What GET /public/waves answers in a fresh demo. */
export function untouchedSchedule(now = new Date()): PublicWaves {
  const today = todayIn(now);
  return { today, waves: demoWaves(today).filter((wave) => wave.fieldworkEnd >= today) };
}
