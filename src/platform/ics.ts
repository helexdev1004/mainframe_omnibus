import { addDays } from "./core/dates";

// Calendar files (.ics): "Add to calendar" for a booked meeting, and for a
// wave's four dates. Outlook, Google Calendar and Apple Calendar open them.

export type IcsEvent = {
  uid: string;
  title: string;
  description?: string;
  /** an all-day event on this day ("2027-01-11")… */
  day?: string;
  /** …or one starting at this moment (ISO), lasting `minutes` */
  start?: string;
  minutes?: number;
};

const escape = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Lines longer than the format allows continue on the next line, indented. */
function fold(line: string) {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 70) {
    parts.push(rest.slice(0, 70));
    rest = ` ${rest.slice(70)}`;
  }
  parts.push(rest);
  return parts.join("\r\n");
}

/** 2026-12-15T08:30:00.000Z → 20261215T083000Z */
const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function icsCalendar(events: IcsEvent[]) {
  const now = stamp(new Date());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//mainframe//omnibus//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const event of events) {
    lines.push("BEGIN:VEVENT", `UID:${event.uid}@mainframe-omnibus`, `DTSTAMP:${now}`);
    if (event.day) {
      lines.push(
        `DTSTART;VALUE=DATE:${event.day.replace(/-/g, "")}`,
        `DTEND;VALUE=DATE:${addDays(event.day, 1).replace(/-/g, "")}`,
      );
    } else if (event.start) {
      const start = new Date(event.start);
      const end = new Date(start.getTime() + (event.minutes ?? 30) * 60_000);
      lines.push(`DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`);
    }
    lines.push(`SUMMARY:${escape(event.title)}`);
    if (event.description) lines.push(`DESCRIPTION:${escape(event.description)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

/** Saves the calendar file, which the visitor's calendar app then opens. */
export function downloadIcs(name: string, events: IcsEvent[]) {
  const url = URL.createObjectURL(new Blob([icsCalendar(events)], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
