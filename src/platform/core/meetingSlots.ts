import { addDays, isDay, todayIn, weekday } from "./dates";
import type { Settings, SlotDay } from "./types";

// When a meeting can be booked: the days and hours in the settings, in the
// team's time zone, minus closed dates, the notice period and the meetings
// already booked.

export const MEETING_TIME_ZONE = "Europe/Brussels";

/** A moment's wall-clock time in `timeZone`, read as if it were UTC. */
function wallClock(ms: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(ms));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
}

/** The moment it is `time` on `day` in `timeZone` (summer time included). */
export function zonedToUtc(day: string, time: string, timeZone = MEETING_TIME_ZONE) {
  const [year, month, date] = day.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const guess = Date.UTC(year, month - 1, date, hour, minute);
  const first = guess - (wallClock(guess, timeZone) - guess);
  // the offset can differ on the other side of a clock change
  return new Date(guess - (wallClock(first, timeZone) - first));
}

/** 1 = Monday … 7 = Sunday */
const isoWeekday = (day: string) => ((weekday(day) + 6) % 7) + 1;

export function parseDays(text: string) {
  return new Set(
    text
      .split(/[,\s]+/)
      .map(Number)
      .filter((day) => Number.isInteger(day) && day >= 1 && day <= 7),
  );
}

/** "09:00-12:00, 13:00-17:00" → [[540, 720], [780, 1020]] (minutes of the day); null if unreadable. */
export function parseHours(text: string): [number, number][] | null {
  const ranges: [number, number][] = [];
  for (const part of text.split(/[,;]+/).map((piece) => piece.trim()).filter(Boolean)) {
    const match = /^(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})$/.exec(part);
    if (!match) return null;
    const from = Number(match[1]) * 60 + Number(match[2]);
    const to = Number(match[3]) * 60 + Number(match[4]);
    if (Number(match[2]) > 59 || Number(match[4]) > 59 || from >= to || to > 24 * 60) return null;
    ranges.push([from, to]);
  }
  return ranges.length ? ranges.sort((a, b) => a[0] - b[0]) : null;
}

/** "2026-12-24, 2026-12-25" → the dates; null if one is not a date. */
export function parseDates(text: string) {
  const dates = text.split(/[,;\s]+/).filter(Boolean);
  return dates.every(isDay) ? dates : null;
}

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** A meeting already booked, as the time it takes up. */
export type Taken = { startsAt: string; minutes: number };

/** Every time that can be booked now, day by day (days with none are left out). */
export function meetingSlots(settings: Settings, now: Date, taken: Taken[]): SlotDay[] {
  const days = parseDays(settings.meetingDays);
  const ranges = parseHours(settings.meetingHours) ?? [];
  const closed = new Set(parseDates(settings.meetingClosedDates) ?? []);
  const step = Math.max(5, settings.meetingMinutes);
  const earliest = now.getTime() + settings.meetingNoticeHours * 3_600_000;
  const busy = taken.map((meeting) => {
    const start = Date.parse(meeting.startsAt);
    return [start, start + meeting.minutes * 60_000] as const;
  });
  const today = todayIn(now, MEETING_TIME_ZONE);

  const result: SlotDay[] = [];
  for (let offset = 0; offset <= settings.meetingWeeksAhead * 7; offset++) {
    const date = addDays(today, offset);
    if (!days.has(isoWeekday(date)) || closed.has(date)) continue;
    const times: SlotDay["times"] = [];
    for (const [from, to] of ranges) {
      for (let minute = from; minute + step <= to; minute += step) {
        const start = zonedToUtc(date, clock(minute)).getTime();
        const end = start + step * 60_000;
        if (start < earliest) continue;
        if (busy.some(([busyStart, busyEnd]) => start < busyEnd && busyStart < end)) continue;
        times.push({ time: clock(minute), startsAt: new Date(start).toISOString() });
      }
    }
    if (times.length) result.push({ date, times });
  }
  return result;
}
