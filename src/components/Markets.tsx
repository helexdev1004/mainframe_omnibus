"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import regionsData from "@/data/regions.json";
import type { Market, Region } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionaries/en";
import Flag from "./Flag";
import { Pause, Play } from "./Icons";
import RegionMap, { type RegionData } from "./RegionMap";
import Reveal from "./Reveal";

const REGIONS = regionsData.regions as (RegionData & { id: Region })[];

// the copy's key for each area
const AREA_KEY = {
  europe: "europe",
  "north-america": "northAmerica",
  "south-america": "southAmerica",
  "asia-pacific": "asiaPacific",
} as const satisfies Record<Region, "europe" | "northAmerica" | "southAmerica" | "asiaPacific">;

// Every area's map is drawn in the same box, so switching areas does not
// move the page: the widest map fills its width, a tall one its height.
const FRAME = { w: 104, h: 80 };

/*
 * The tour. The section moves through the areas by itself, so that a visitor
 * sees at a glance that the omnibus runs on several continents: in each area
 * it lights a few markets, one after another, then moves on to the next area.
 * The bar in the current area's button shows how long until it does.
 *
 * It stops while someone points at the list (or a market in it) or has
 * focus in it, and with the pause button; it only runs while the section is
 * in view, and not at all for those who ask for reduced motion.
 */
const STEP_MS = 2400; // one market
const STEPS = 3; // markets shown per visit to an area
const VISIT_MS = STEP_MS * STEPS;
const LEAVE_MS = 650; // how long the previous area's map takes to fade out

/**
 * The order in which an area's markets are shown: a stride through the
 * (alphabetical) list, so that one after another they are spread across the
 * map rather than neighbours, and each visit carries on where the last left.
 */
function tourOrder(count: number) {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  let stride = Math.max(1, Math.round(count * 0.38));
  while (count > 1 && gcd(stride, count) !== 1) stride++;
  return Array.from({ length: count }, (_, i) => (i * stride) % count);
}

export default function Markets({
  t,
  markets,
}: {
  t: Dictionary["markets"];
  /** every market the omnibus runs in, named and sorted for this language */
  markets: Market[];
}) {
  const lists = useMemo(
    () => REGIONS.map((entry) => markets.filter((market) => market.region === entry.id)),
    [markets],
  );
  const orders = useMemo(() => lists.map((list) => tourOrder(list.length)), [lists]);

  const [area, setArea] = useState(0);
  const [step, setStep] = useState(0);
  // how far the tour has got in each area, across visits
  const [visited, setVisited] = useState(() => REGIONS.map(() => 0));
  // a market someone points at or has focus on; it holds the tour
  const [held, setHeld] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [leaving, setLeaving] = useState<{ area: number; key: string } | null>(null);

  const section = useRef<HTMLElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const clock = useRef(0); // ms into the current visit

  const list = lists[area];
  const order = orders[area];
  const tourIndex = order.length ? order[(visited[area] + step) % order.length] : 0;
  const activeIndex = held ?? tourIndex;
  const active = list[activeIndex];
  const running = playing && inView && !over && held === null;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    const node = section.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.25,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /** Shows another area: the map cross-fades, and its list comes in. */
  const goTo = (next: number) => {
    if (next === area) return;
    setLeaving({ area, key: active?.key ?? "" });
    setVisited((counts) => counts.map((count, i) => (i === area ? count + step + 1 : count)));
    setArea(next);
    setStep(0);
    setHeld(null);
    clock.current = 0;
  };

  // a new visit's bar starts empty
  useEffect(() => {
    if (bar.current) bar.current.style.transform = "scaleX(0)";
  }, [area]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(null), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  // The clock: steps through the area's markets, then moves on.
  const goToRef = useRef(goTo);
  goToRef.current = goTo;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      clock.current += Math.min(now - last, 100);
      last = now;
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(clock.current / VISIT_MS, 1)})`;
      if (clock.current >= VISIT_MS) goToRef.current((area + 1) % REGIONS.length);
      else setStep(Math.floor(clock.current / STEP_MS));
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, area]);

  const map = REGIONS[area];
  const leavingMap = leaving ? REGIONS[leaving.area] : null;
  const mapBox = (entry: RegionData) => ({ width: `min(100cqw, calc(100cqh * ${entry.w} / ${entry.h}))` });

  return (
    <section ref={section} id="markets" className="markets-bg relative isolate overflow-hidden text-white">
      {/* Small screens read top to bottom: intro, map, list.
          Wide screens put the map beside the intro and the list. */}
      <div className="mx-auto grid max-w-[1320px] gap-x-4 gap-y-9 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:px-10 lg:py-24">
        <Reveal className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <p className="eyebrow">{t.eyebrow}</p>
          <h2 className="display mt-5 text-[clamp(2.4rem,3.9vw,3.6rem)]">
            {t.title}
            <br />
            <em className="text-sun">{t.accent}</em>
          </h2>
          <p className="mt-6 max-w-[500px] text-[18px] leading-[1.55] text-white/75">{t.body}</p>
        </Reveal>

        <Reveal
          delay={0.15}
          className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:-mr-16 lg:self-center xl:-mr-24"
        >
          {/* the area's map; the previous one fades out underneath */}
          <div
            className="grid w-full place-items-center"
            style={{ aspectRatio: `${FRAME.w} / ${FRAME.h}`, containerType: "size" }}
          >
            {/* keyed by area, so the map that leaves is the same one that was
                showing – it fades out as it was, rather than being redrawn */}
            {leavingMap && leaving && (
              <div key={leavingMap.id} className="markets-map" data-state="out" style={mapBox(leavingMap)}>
                <RegionMap region={leavingMap} active={leaving.key} />
              </div>
            )}
            <div key={map.id} className="markets-map" data-state="in" style={mapBox(map)}>
              <RegionMap region={map} active={active?.key ?? ""}>
                {active && (
                  <div
                    key={active.key}
                    className="fade-up flex items-center gap-2.5 whitespace-nowrap rounded-full border border-white/15 bg-[#1b1b1d]/92 py-1.5 pl-1.5 pr-4 text-[13.5px] font-bold shadow-[0_18px_40px_-12px_rgb(0_0_0/0.9)]"
                  >
                    <Flag code={active.code} size={24} />
                    {active.name}
                    <span className="font-semibold text-white/55">· {t.sample}</span>
                  </div>
                )}
              </RegionMap>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-start-1 lg:row-start-2 lg:self-start">
          <div
            // a mouse holds the tour while it is over the list; on a touch
            // screen a tap holds it until focus moves elsewhere (see onBlur)
            onPointerEnter={(event) => event.pointerType === "mouse" && setOver(true)}
            onPointerLeave={(event) => {
              if (event.pointerType !== "mouse") return;
              setOver(false);
              setHeld(null);
            }}
            onFocus={() => setOver(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setOver(false);
                setHeld(null);
              }
            }}
          >
            <p className="markets-list-label">{t.list}</p>
            <div className="mt-4 flex max-w-[600px] flex-wrap items-center gap-2">
              <div role="tablist" aria-label={t.areas.label} className="flex flex-wrap gap-2">
                {REGIONS.map((entry, i) => (
                  <button
                    key={entry.id}
                    id={`markets-tab-${entry.id}`}
                    type="button"
                    role="tab"
                    aria-selected={i === area}
                    aria-controls={`markets-panel-${entry.id}`}
                    className="markets-area"
                    onClick={() => goTo(i)}
                  >
                    {t.areas[AREA_KEY[entry.id]]}
                    <span aria-hidden className="markets-area-bar" ref={i === area ? bar : undefined} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="markets-play"
                aria-label={playing ? t.areas.pause : t.areas.play}
                aria-pressed={!playing}
                onClick={() => setPlaying((value) => !value)}
              >
                {playing ? <Pause size={14} /> : <Play size={14} />}
              </button>
            </div>

            {/* Every area's list sits in the same place, the tallest setting
                the height, so the page does not jump as the areas change. */}
            <div className="mt-4 grid max-w-[600px]">
              {REGIONS.map((entry, i) => (
                <ul
                  key={entry.id}
                  id={`markets-panel-${entry.id}`}
                  role="tabpanel"
                  aria-labelledby={`markets-tab-${entry.id}`}
                  className="markets-list"
                  data-shown={i === area || undefined}
                  inert={i !== area}
                >
                  {lists[i].map((market, m) => (
                    <li key={market.code} style={{ "--i": m } as React.CSSProperties}>
                      <button
                        type="button"
                        className="chip chip-compact"
                        data-active={i === area && m === activeIndex}
                        onPointerEnter={() => setHeld(m)}
                        onFocus={() => setHeld(m)}
                        onClick={() => setHeld(m)}
                      >
                        <Flag code={market.code} size={20} />
                        {market.name}
                      </button>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
