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
} as const;

/**
 * The waves on a month calendar: each wave's four dates, in four colours.
 * A date of a wave that `canOpen` leads to it (to book it).
 */
export default function WaveCalendar({
  waves,
  names,
  locale,
  t,
  onOpen,
  canOpen = () => true,
}: {
  waves: Wave[];
  /** market names in this language, by market code */
  names: Record<string, string>;
  locale: string;
  t: Copy;
  onOpen?: (wave: Wave) => void;
  canOpen?: (wave: Wave) => boolean;
}) {
  const items: BoardItem[] = waves.flatMap((wave) =>
    DATES.map(([field, kind]) => {
      const name = names[wave.market] ?? wave.market.toUpperCase();
      return {
        key: `${wave.id}-${kind}`,
        day: wave[field],
        label: name,
        title: `${t.legend[kind]}: ${name}`,
        kind,
        flag: wave.market,
        onOpen: onOpen && canOpen(wave) ? () => onOpen(wave) : undefined,
      };
    }),
  );

  return (
    <MonthBoard
      items={items}
      locale={locale}
      month={todayIn(new Date()).slice(0, 7)}
      labels={{ previous: t.previous, next: t.next, empty: t.noDates }}
      legend={(["due", "start", "end", "delivery"] as const).map((kind) => (
        <span key={kind} style={{ "--swatch": SWATCH[kind] } as React.CSSProperties}>
          {t.legend[kind]}
        </span>
      ))}
    />
  );
}

export type WavesView = "list" | "calendar";

const VIEW_KEY = "mainframe:waves-view";

/** List or calendar: the calendar first, and whichever the visitor chose since. */
export function useWavesView() {
  const [view, setView] = useState<WavesView>("calendar");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_KEY);
      if (saved === "list" || saved === "calendar") setView(saved);
    } catch {
      // no storage: the calendar it is
    }
  }, []);
  const choose = (next: WavesView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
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
