"use client";

import { useState } from "react";
import { todayIn } from "@/platform/core/dates";
import { longDate } from "@/platform/format";
import Flag from "../Flag";
import { monthGrid, monthTitle, shiftMonth, weekdayNames } from "./calendar";
import { ChevronLeft, ChevronRight, Lock } from "./icons";

/** One thing on a day: a wave's date, a meeting. */
export type BoardItem = {
  key: string;
  day: string;
  label: string;
  /** read out and shown on hover: what the short label stands for */
  title: string;
  /**
   * colour, styled by [data-kind] in platform.css: a wave's four dates
   * (admin), a wave's status for a client, or a meeting
   */
  kind: "due" | "start" | "end" | "delivery" | "booked" | "open" | "past" | "results" | "meeting";
  flag?: string;
  /** after the label, never cut short: "(free)" */
  suffix?: string;
  /** shows a padlock after the label: the wave can no longer be booked */
  locked?: boolean;
  onOpen?: () => void;
};

/**
 * A month calendar with things on its days. Wide screens get the grid;
 * phones a list of the days that have something on them.
 */
export default function MonthBoard({
  items,
  locale,
  labels,
  month: initial,
  legend,
}: {
  items: BoardItem[];
  locale: string;
  labels: { previous: string; next: string; empty: string };
  /** the month to open on */
  month: string;
  legend?: React.ReactNode;
}) {
  const [month, setMonth] = useState(initial);
  const days = monthGrid(month);
  const byDay = new Map<string, BoardItem[]>();
  for (const item of items) byDay.set(item.day, [...(byDay.get(item.day) ?? []), item]);
  const months = items.map((item) => item.day.slice(0, 7)).sort();
  const first = months[0] && months[0] < initial ? months[0] : initial;
  const last = months.at(-1) && months.at(-1)! > initial ? months.at(-1)! : initial;
  // today where the team is, like every other date on the platform
  const today = todayIn(new Date());
  const agenda = days.filter((day) => day.slice(0, 7) === month && byDay.has(day));

  const chip = (item: BoardItem) => {
    const content = (
      <>
        {item.flag && <Flag code={item.flag} size={14} />}
        <span className="truncate">{item.label}</span>
        {item.suffix && <span className="shrink-0 font-semibold opacity-80">{item.suffix}</span>}
        {item.locked && <Lock size={13} strokeWidth={2.2} className="ml-auto" />}
      </>
    );
    return item.onOpen ? (
      <button
        key={item.key}
        type="button"
        className="pf-wevent"
        data-kind={item.kind}
        title={item.title}
        aria-label={item.title}
        onClick={item.onOpen}
      >
        {content}
      </button>
    ) : (
      <span key={item.key} className="pf-wevent" data-kind={item.kind} title={item.title}>
        {content}
      </span>
    );
  };

  return (
    <section className="pf-board">
      <div className="pf-board-head">
        <button
          type="button"
          className="pf-cal-nav"
          aria-label={labels.previous}
          disabled={month <= first}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <ChevronLeft size={20} />
        </button>
        <h3 className="pf-board-title" aria-live="polite">
          {monthTitle(month, locale)}
        </h3>
        <button
          type="button"
          className="pf-cal-nav"
          aria-label={labels.next}
          disabled={month >= last}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      {legend && <div className="pf-board-legend">{legend}</div>}

      <div className="pf-board-grid" role="presentation">
        {weekdayNames(locale).map((name) => (
          <span key={name} className="pf-board-dow">
            {name}
          </span>
        ))}
        {days.map((day) => (
          <div
            key={day}
            className="pf-board-cell"
            data-outside={day.slice(0, 7) !== month || undefined}
            data-today={day === today || undefined}
          >
            <span className="pf-board-num">{Number(day.slice(8))}</span>
            {byDay.get(day)?.map(chip)}
          </div>
        ))}
      </div>

      <div className="pf-board-agenda">
        {agenda.length ? (
          agenda.map((day) => (
            <div key={day} className="pf-board-agenda-day">
              <p className="pf-board-agenda-date" data-today={day === today || undefined}>
                {longDate(day, locale)}
              </p>
              <div className="grid gap-1.5">{byDay.get(day)?.map(chip)}</div>
            </div>
          ))
        ) : (
          <p className="pf-empty m-4">{labels.empty}</p>
        )}
      </div>
    </section>
  );
}
