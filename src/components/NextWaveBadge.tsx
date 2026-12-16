"use client";

import { fill } from "@/i18n/fill";
import { usePublicWaves } from "@/platform/client/publicWaves";
import { dayMonth, monthYear } from "@/platform/format";
import { ArrowRight } from "./Icons";

/**
 * The hero's pill: "Next wave · Germany · January 2027 · Book by 18 Dec" –
 * the next wave that can still be booked, and until when. Built into the
 * static page with `initial`, then brought up to date from the live
 * schedule, which also gives the deadline (shown from 640px).
 */
export default function NextWaveBadge({
  label,
  bookBy,
  locale,
  names,
  initial,
  className,
  style,
}: {
  label: string;
  /** "Book by {date}" */
  bookBy: string;
  locale: string;
  names: Record<string, string>;
  initial: { country: string; when: string } | null;
  className?: string;
  style?: React.CSSProperties;
}) {
  const { data } = usePublicWaves({ whenIdle: true });
  const next = data?.waves
    .filter((wave) => wave.phase === "open")
    .sort((a, b) => a.questionsDue.localeCompare(b.questionsDue))[0];
  const shown: { country: string; when: string; due?: string } | null = data
    ? next
      ? {
          country: names[next.market] ?? next.market.toUpperCase(),
          when: monthYear(next.fieldworkStart, locale),
          due: fill(bookBy, { date: dayMonth(next.questionsDue, locale) }),
        }
      : null
    : initial;

  return (
    <a
      href="#waves"
      className={`group inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/[0.06] py-1.5 pl-3.5 pr-3 text-[13px] font-semibold leading-snug text-white/85 transition-colors duration-300 hover:border-sun/60 hover:text-white ${className ?? ""}`}
      style={style}
    >
      <span className="pulse-dot shrink-0" />
      <span>
        {shown ? `${label} · ${shown.country} · ${shown.when}` : label}
        {shown?.due && <span className="hidden text-sun sm:inline"> · {shown.due}</span>}
      </span>
      <ArrowRight
        size={14}
        className="shrink-0 text-sun transition-transform duration-500 group-hover:translate-x-1"
      />
    </a>
  );
}
