"use client";

import { fill } from "@/i18n/fill";
import { usePublicWaves } from "@/platform/client/publicWaves";
import { dayMonth, monthYear } from "@/platform/format";
import { moreOpenWaves, type MoreWavesText } from "@/platform/openWaves";
import Flag from "./Flag";
import { ArrowRight } from "./Icons";

/** How many waves the card lists; the rest are counted in a line below them. */
const SHOWN = 3;

/**
 * The hero's "Open for booking" card (wide screens): the next few waves that
 * can still be booked, each with its booking deadline, linking down to the
 * waves section, then how many more are open and a link to the full schedule.
 * It comes in once the schedule has loaded, and is left out when nothing is
 * open.
 */
export default function OpenWaves({
  title,
  bookBy,
  free,
  more,
  all,
  scheduleHref,
  locale,
  names,
  className = "",
}: {
  title: string;
  /** "Book by {date}" */
  bookBy: string;
  /** the label of a free wave */
  free: string;
  /** "+{n} more in other countries", in its three forms */
  more: MoreWavesText;
  /** "View full omnibus schedule" */
  all: string;
  scheduleHref: string;
  locale: string;
  /** market names in this language, by market code */
  names: Record<string, string>;
  className?: string;
}) {
  const { data } = usePublicWaves({ whenIdle: true });
  const bookable = (data?.waves ?? [])
    .filter((wave) => wave.phase === "open")
    .sort((a, b) => a.questionsDue.localeCompare(b.questionsDue));
  const open = bookable.slice(0, SHOWN);
  if (!open.length) return null;
  const others = moreOpenWaves(open, bookable.slice(SHOWN), more);

  return (
    <aside className={`open-waves ${className}`} aria-label={title}>
      <p className="open-waves-title">
        <span className="pulse-dot shrink-0" />
        {title}
      </p>
      <ul className="mt-3 grid gap-1">
        {open.map((wave, index) => (
          <li key={wave.id} style={{ "--i": index } as React.CSSProperties}>
            <a href="#waves" className="open-waves-row">
              <Flag code={wave.market} size={26} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-bold text-white">{names[wave.market] ?? wave.market}</span>
                  {wave.type === "free" && <span className="open-waves-free">{free}</span>}
                </span>
                <span className="block text-[12.5px] text-white/55">
                  {monthYear(wave.fieldworkStart, locale)} · {fill(bookBy, { date: dayMonth(wave.questionsDue, locale) })}
                </span>
              </span>
              <ArrowRight size={15} className="shrink-0 text-sun" />
            </a>
          </li>
        ))}
      </ul>
      {others && <p className="open-waves-more">{others}</p>}
      <a href={scheduleHref} className="open-waves-all">
        {all}
        <ArrowRight size={14} />
      </a>
    </aside>
  );
}
