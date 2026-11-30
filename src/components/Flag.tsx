import { useId } from "react";

/* Simplified flags drawn on a 24×24 square and cropped to a circle.
   Keyed by ISO 3166-1 alpha-2 code – the same code scripts/generate-geo.mjs
   gives each market, so a new market needs a flag here under its code. */

/** Three equal bands, top to bottom. */
const bands = (top: string, middle: string, bottom: string) => (
  <>
    <rect width="24" height="8" fill={top} />
    <rect y="8" width="24" height="8" fill={middle} />
    <rect y="16" width="24" height="8" fill={bottom} />
  </>
);

/** Three equal bands, hoist to fly. */
const pales = (left: string, middle: string, right: string) => (
  <>
    <rect width="8" height="24" fill={left} />
    <rect x="8" width="8" height="24" fill={middle} />
    <rect x="16" width="8" height="24" fill={right} />
  </>
);

/** A Nordic cross, optionally with a narrower cross laid inside it. */
const nordic = (field: string, cross: string, inner?: string) => (
  <>
    <rect width="24" height="24" fill={field} />
    <path fill={cross} d="M6 0h6v24H6zM0 9h24v6H0z" />
    {inner && <path fill={inner} d="M7.5 0h3v24h-3zM0 10.5h24v3H0z" />}
  </>
);

const FLAGS = {
  at: bands("#ed2939", "#fff", "#ed2939"),
  be: pales("#1a1a1a", "#fdda24", "#ef3340"),
  bg: bands("#fff", "#00966e", "#d62612"),
  hr: (
    <>
      {bands("#e8112d", "#fff", "#171796")}
      <rect x="8.7" y="7.7" width="6.6" height="7.8" rx="0.8" fill="#fff" stroke="#e8112d" strokeWidth="0.6" />
      <path fill="#e8112d" d="M9 8h2v2.4H9zM13 8h2v2.4h-2zM11 10.4h2v2.4h-2zM9 12.8h2v2.4H9zM13 12.8h2v2.4h-2z" />
    </>
  ),
  cz: (
    <>
      <rect width="24" height="12" fill="#fff" />
      <rect y="12" width="24" height="12" fill="#d7141a" />
      <path fill="#11457e" d="M0 0 12 12 0 24z" />
    </>
  ),
  dk: (
    <>
      <rect width="24" height="24" fill="#c8102e" />
      <path fill="#fff" d="M7 0h3.6v24H7zM0 10.2h24v3.6H0z" />
    </>
  ),
  ee: bands("#0072ce", "#141414", "#fff"),
  fi: (
    <>
      <rect width="24" height="24" fill="#fff" />
      <path fill="#003580" d="M6.5 0h4.4v24H6.5zM0 9.8h24v4.4H0z" />
    </>
  ),
  fr: pales("#1f47a8", "#fff", "#e8343f"),
  de: bands("#141414", "#dd1f26", "#ffce00"),
  gr: (
    <>
      <rect width="24" height="24" fill="#0d5eaf" />
      <path fill="#fff" d="M0 2.67h24v2.67H0zM0 8h24v2.67H0zM0 13.33h24V16H0zM0 18.67h24v2.67H0z" />
      <rect width="13.33" height="13.33" fill="#0d5eaf" />
      <path fill="#fff" d="M5.33 0H8v13.33H5.33zM0 5.33h13.33V8H0z" />
    </>
  ),
  hu: bands("#ce2939", "#fff", "#477050"),
  ie: pales("#169b62", "#fff", "#ff883e"),
  it: pales("#149954", "#fff", "#d8323f"),
  lv: (
    <>
      <rect width="24" height="24" fill="#9e3039" />
      <rect y="9.6" width="24" height="4.8" fill="#fff" />
    </>
  ),
  lt: bands("#fdb913", "#006a44", "#c1272d"),
  nl: bands("#ae1c28", "#fff", "#21468b"),
  no: nordic("#ba0c2f", "#fff", "#00205b"),
  pl: (
    <>
      <rect width="24" height="12" fill="#fff" />
      <rect y="12" width="24" height="12" fill="#dc2540" />
    </>
  ),
  pt: (
    <>
      <rect width="24" height="24" fill="#da291c" />
      <rect width="9.6" height="24" fill="#046a38" />
      <circle cx="9.6" cy="12" r="3.6" fill="#ffe900" />
      <rect x="8.1" y="10.2" width="3" height="3.6" rx="1" fill="#da291c" stroke="#fff" strokeWidth="0.6" />
    </>
  ),
  ro: pales("#002b7f", "#fcd116", "#ce1126"),
  rs: (
    <>
      {bands("#c6363c", "#0c4076", "#fff")}
      <path fill="#c6363c" stroke="#fff" strokeWidth="0.7" d="M6.4 7.4h4.6v3.8c0 1.6-1 2.7-2.3 3.2-1.3-.5-2.3-1.6-2.3-3.2z" />
      <circle cx="8.7" cy="10.6" r="1" fill="#fff" />
    </>
  ),
  sk: (
    <>
      {bands("#fff", "#0b4ea2", "#ee1c25")}
      <path fill="#ee1c25" stroke="#fff" strokeWidth="0.8" d="M6 6.8h5.4v4.8c0 2-1.2 3.4-2.7 4-1.5-.6-2.7-2-2.7-4z" />
      <path fill="none" stroke="#fff" strokeWidth="0.8" d="M8.7 8.3v5.6M7.5 9.8h2.4M7.1 11.4h3.2" />
    </>
  ),
  si: (
    <>
      {bands("#fff", "#005da4", "#ed1c24")}
      <path fill="#005da4" stroke="#ed1c24" strokeWidth="0.6" d="M5.8 4.6h4.8v3.8c0 1.6-1.1 2.7-2.4 3.2-1.3-.5-2.4-1.6-2.4-3.2z" />
      <path fill="#fff" d="m6.5 9.4 1.7-2.5 1.7 2.5z" />
    </>
  ),
  es: (
    <>
      <rect width="24" height="24" fill="#c8102e" />
      <rect y="6" width="24" height="12" fill="#ffc400" />
      <rect x="6.2" y="9.4" width="3.4" height="5.2" rx="1" fill="#c8102e" opacity="0.85" />
    </>
  ),
  se: (
    <>
      <rect width="24" height="24" fill="#006aa7" />
      <path fill="#fecc00" d="M7 0h3.6v24H7zM0 10.2h24v3.6H0z" />
    </>
  ),
  ch: (
    <>
      <rect width="24" height="24" fill="#da291c" />
      <path fill="#fff" d="M10 5.5h4v13h-4zM5.5 10h13v4h-13z" />
    </>
  ),
  tr: (
    <>
      <rect width="24" height="24" fill="#e30a17" />
      <circle cx="10" cy="12" r="5.6" fill="#fff" />
      <circle cx="11.5" cy="12" r="4.5" fill="#e30a17" />
      <path
        fill="#fff"
        d="m16.6 9.3.75 1.84 1.98.15-1.52 1.28.48 1.93-1.69-1.05-1.69 1.05.48-1.93-1.52-1.28 1.98-.15z"
      />
    </>
  ),
  gb: (
    <>
      <rect width="24" height="24" fill="#1a2f77" />
      <path stroke="#fff" strokeWidth="4.4" d="M-2 -2 26 26M26 -2-2 26" />
      <path stroke="#d21f34" strokeWidth="1.7" d="M-2 -2 26 26M26 -2-2 26" />
      <path stroke="#fff" strokeWidth="7" d="M12 0v24M0 12h24" />
      <path stroke="#d21f34" strokeWidth="4" d="M12 0v24M0 12h24" />
    </>
  ),
} satisfies Record<string, React.ReactNode>;

export type FlagCode = keyof typeof FLAGS;

export default function Flag({
  code,
  size = 24,
  className = "",
}: {
  /** a FlagCode; any other value draws a plain disc instead of failing */
  code: string;
  size?: number;
  className?: string;
}) {
  const id = useId();
  const art = (FLAGS as Record<string, React.ReactNode>)[code];
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden
      className={`shrink-0 rounded-full ring-1 ring-black/10 ${className}`}
    >
      <clipPath id={id}>
        <circle cx="12" cy="12" r="12" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        {art ?? <rect width="24" height="24" fill="#8a8674" />}
      </g>
    </svg>
  );
}
