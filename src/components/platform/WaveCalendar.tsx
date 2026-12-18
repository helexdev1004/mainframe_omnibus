"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n";
import { todayIn } from "@/platform/core/dates";
import type { Wave } from "@/platform/core/types";
import { Calendar, ListIcon } from "./icons";
import MonthBoard, { type BoardItem } from "./MonthBoard";

type Copy = Dictionary["calendar"];

const DATES = [
  ["questionsDue", "due"],
  ["fieldworkStart", "start"],
  ["fieldworkEnd", "end"],
  ["deliveryDate", "delivery"],
] as const;

const SWATCH = {
  due: "var(--color-sun)",
  start: "#141414",
  end: "rgb(17 17 17 / 0.1)",
  delivery: "#cfe8c8",
  booked: "#141414",
  open: "var(--color-sun)",
  results: "#cfe8c8",
  past: "rgb(17 17 17 / 0.1)",
} as const;

/**
 * The waves on a month calendar.
 *
 * · "dates" (the mainframe team): each wave's four dates, in four colours.
 * · "status" (clients and visitors): each wave once, on the day its
 *   questions are due, coloured by where it stands for this team – black
 *   when the team booked it, yellow while it is open, grey once it closed
 *   unbooked – plus, for the team's own waves, the day the results are
 *   ready, in green. "(free)" follows a free wave's name, and a padlock
 *   marks a wave that can no longer be booked.
 *
 * A wave that `canOpen` leads to its page (to book it) when clicked.
 */
export default function WaveCalendar({
  waves,
  names,
  locale,
  t,
  onOpen,
  canOpen = () => true,
  mode = "dates",
  isBooked,
}: {
  waves: Wave[];
  /** market names in this language, by market code */
  names: Record<string, string>;
  locale: string;
  t: Copy;
  onOpen?: (wave: Wave) => void;
  canOpen?: (wave: Wave) => boolean;
  mode?: "dates" | "status";
  /** whether the team booked this wave; absent for visitors */
  isBooked?: (wave: Wave) => boolean;
}) {
  const nameOf = (wave: Wave) => names[wave.market] ?? wave.market.toUpperCase();
  const open = (wave: Wave) => (onOpen && canOpen(wave) ? () => onOpen(wave) : undefined);

  const items: BoardItem[] =
    mode === "dates"
      ? waves.flatMap((wave) =>
          DATES.map(([field, kind]) => ({
            key: `${wave.id}-${kind}`,
            day: wave[field],
            label: nameOf(wave),
            title: `${t.legend[kind]}: ${nameOf(wave)}`,
            kind,
            flag: wave.market,
            onOpen: open(wave),
          })),
        )
      : waves.flatMap((wave) => {
          const name = nameOf(wave);
          const booked = isBooked?.(wave) ?? false;
          const locked = wave.phase !== "open";
          const kind = booked ? "booked" : locked ? "past" : "open";
          const suffix = wave.type === "free" ? `(${t.free})` : undefined;
          const status = [t.status[kind], locked ? t.closed : ""].filter(Boolean).join(" · ");
          const main: BoardItem = {
            key: `${wave.id}-due`,
            day: wave.questionsDue,
            label: name,
            suffix,
            title: `${name}${suffix ? ` ${suffix}` : ""} – ${t.legend.due} – ${status}`,
            kind,
            locked,
            flag: wave.market,
            onOpen: open(wave),
          };
          if (!booked) return [main];
          const results: BoardItem = {
            key: `${wave.id}-results`,
            day: wave.deliveryDate,
            label: name,
            suffix,
            title: `${name} – ${t.status.results}`,
            kind: "results",
            flag: wave.market,
            onOpen: open(wave),
          };
          return [main, results];
        });

  const legend: (keyof typeof SWATCH)[] =
    mode === "dates" ? ["due", "start", "end", "delivery"] : isBooked ? ["booked", "open", "results", "past"] : ["open", "past"];
  const legendText = (kind: keyof typeof SWATCH) =>
    kind === "due" || kind === "start" || kind === "end" || kind === "delivery" ? t.legend[kind] : t.status[kind];

  return (
    <MonthBoard
      items={items}
      locale={locale}
      month={todayIn(new Date()).slice(0, 7)}
      labels={{ previous: t.previous, next: t.next, empty: t.noDates }}
      legend={legend.map((kind) => (
        <span key={kind} style={{ "--swatch": SWATCH[kind] } as React.CSSProperties}>
          {legendText(kind)}
        </span>
      ))}
    />
  );
}

export type WavesView = "list" | "calendar";

const VIEW_KEY = "mainframe:waves-view";

/**
 * List or calendar: `first` to begin with, then whichever the visitor chose.
 * The choice is remembered between visits; with `forVisit`, only until the
 * tab is closed, so that each visit starts with `first` again (the client
 * portal starts with the list, as Ray asked).
 */
export function useWavesView(first: WavesView = "calendar", { forVisit = false } = {}) {
  const [view, setView] = useState<WavesView>(first);
  const key = forVisit ? `${VIEW_KEY}:visit` : VIEW_KEY;
  useEffect(() => {
    try {
      const saved = (forVisit ? sessionStorage : localStorage).getItem(key);
      if (saved === "list" || saved === "calendar") setView(saved);
    } catch {
      // no storage: the first view it is
    }
  }, [forVisit, key]);
  const choose = (next: WavesView) => {
    setView(next);
    try {
      (forVisit ? sessionStorage : localStorage).setItem(key, next);
    } catch {
      // the choice is a convenience only
    }
  };
  return [view, choose] as const;
}

export function ViewSwitch({
  value,
  onChange,
  t,
}: {
  value: WavesView;
  onChange: (view: WavesView) => void;
  t: Pick<Copy, "view" | "list" | "calendar">;
}) {
  return (
    <div className="pf-switch" role="group" aria-label={t.view}>
      <button type="button" aria-pressed={value === "calendar"} onClick={() => onChange("calendar")}>
        <Calendar size={16} />
        {t.calendar}
      </button>
      <button type="button" aria-pressed={value === "list"} onClick={() => onChange("list")}>
        <ListIcon size={16} />
        {t.list}
      </button>
    </div>
  );
}
