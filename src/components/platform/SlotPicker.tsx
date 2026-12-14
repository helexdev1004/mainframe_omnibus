"use client";

import { useMemo, useState } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import type { MeetingSlots } from "@/platform/core/types";
import { longDate, meetingTime } from "@/platform/format";
import { Alert } from "../Icons";
import { monthGrid, monthTitle, shiftMonth, weekdayNames } from "./calendar";
import { ChevronLeft, ChevronRight, Clock } from "./icons";

/**
 * Choosing a meeting time: a month calendar in which the days with free
 * times can be picked, then that day's free times. The times are the team's
 * (Central European Time), and say so.
 */
export default function SlotPicker({
  id,
  slots,
  value,
  onChange,
  locale,
  t,
  error,
}: {
  id: string;
  slots: MeetingSlots;
  /** the chosen time (ISO), or null */
  value: string | null;
  onChange: (startsAt: string | null) => void;
  locale: string;
  t: Dictionary["meeting"];
  error: string | null;
}) {
  const days = useMemo(() => new Map(slots.days.map((entry) => [entry.date, entry.times])), [slots]);
  const firstMonth = slots.days[0]?.date.slice(0, 7) ?? "";
  const lastMonth = slots.days.at(-1)?.date.slice(0, 7) ?? "";
  const chosenDay = value
    ? (slots.days.find((entry) => entry.times.some((slot) => slot.startsAt === value))?.date ?? null)
    : null;
  const [month, setMonth] = useState(chosenDay?.slice(0, 7) ?? firstMonth);
  const [day, setDay] = useState<string | null>(chosenDay);
  const times = day ? (days.get(day) ?? []) : [];

  return (
    <fieldset className="pf-slots" aria-describedby={error ? `${id}-error` : `${id}-note`}>
      <legend className="field-label">{t.fields.slot}</legend>
      <p id={`${id}-note`} className="field-hint mt-1">
        {t.zoneNote}
      </p>

      <div className="pf-cal mt-3">
        <div className="pf-cal-head">
          <button
            type="button"
            className="pf-cal-nav"
            aria-label={t.previousMonth}
            disabled={month <= firstMonth}
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            <ChevronLeft size={18} />
          </button>
          <p className="pf-cal-title" aria-live="polite">
            {monthTitle(month, locale)}
          </p>
          <button
            type="button"
            className="pf-cal-nav"
            aria-label={t.nextMonth}
            disabled={month >= lastMonth}
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="pf-cal-grid">
          {weekdayNames(locale).map((name) => (
            <span key={name} className="pf-cal-dow" aria-hidden>
              {name}
            </span>
          ))}
          {monthGrid(month).map((date) => {
            const outside = date.slice(0, 7) !== month;
            const free = !outside && days.has(date);
            return (
              <button
                key={date}
                type="button"
                className="pf-cal-day"
                disabled={!free}
                data-outside={outside || undefined}
                aria-pressed={free ? day === date : undefined}
                aria-label={longDate(date, locale)}
                onClick={() => {
                  setDay(date);
                  // a time chosen on another day no longer applies
                  if (value && !days.get(date)?.some((slot) => slot.startsAt === value)) onChange(null);
                }}
              >
                {Number(date.slice(8))}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        {day ? (
          <>
            <p className="pf-small mb-2.5 font-bold">{fill(t.timesOn, { date: longDate(day, locale) })}</p>
            <div className="pf-times">
              {times.map((slot) => (
                <button
                  key={slot.startsAt}
                  type="button"
                  className="pf-time"
                  aria-pressed={value === slot.startsAt}
                  onClick={() => onChange(slot.startsAt)}
                >
                  {slot.time}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="pf-small pf-muted">{t.chooseDay}</p>
        )}
      </div>

      {value && (
        <p className="pf-chosen mt-4" role="status">
          <Clock size={18} strokeWidth={2.1} />
          <span>{fill(t.chosen, { when: meetingTime(value, locale) })}</span>
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field-error mt-3">
          <Alert size={16} strokeWidth={2.2} />
          <span>{error}</span>
        </p>
      )}
    </fieldset>
  );
}
