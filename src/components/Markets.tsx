"use client";

import { useEffect, useState } from "react";
import regionsData from "@/data/regions.json";
import type { Market, Region } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionaries/en";
import Flag from "./Flag";
import RegionMap, { type RegionData } from "./RegionMap";
import Reveal from "./Reveal";

const REGIONS = regionsData.regions as (RegionData & { id: Region })[];

// the copy's key for each area
const AREA_KEY = {
  europe: "europe",
  "north-america": "northAmerica",
  "south-america": "southAmerica",
  "asia-pacific": "asiaPacific",
} as const satisfies Record<Region, keyof Dictionary["markets"]["areas"]>;

// Every area's map is drawn in the same box, so switching areas does not
// move the page: the widest map fills its width, a tall one its height.
const FRAME = { w: 104, h: 80 };

export default function Markets({
  t,
  markets,
}: {
  t: Dictionary["markets"];
  /** every market the omnibus runs in, named and sorted for this language */
  markets: Market[];
}) {
  const [region, setRegion] = useState<Region>("europe");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const map = REGIONS.find((entry) => entry.id === region) ?? REGIONS[0];
  const list = markets.filter((market) => market.region === region);

  // Tour the area's markets until someone points at one.
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % list.length), 2600);
    return () => window.clearInterval(timer);
  }, [paused, list.length]);

  const active = list[index % list.length];
  const choose = (i: number) => {
    setPaused(true);
    setIndex(i);
  };
  const showArea = (next: Region) => {
    setRegion(next);
    setIndex(0);
    setPaused(false);
  };

  return (
    <section id="markets" className="markets-bg relative isolate overflow-hidden text-white">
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
          <div
            className="grid w-full place-items-center"
            style={{ aspectRatio: `${FRAME.w} / ${FRAME.h}`, containerType: "size" }}
          >
            <div style={{ width: `min(100cqw, calc(100cqh * ${map.w} / ${map.h}))` }}>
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
          <p className="markets-list-label">{t.list}</p>
          <div role="tablist" aria-label={t.areas.label} className="mt-4 flex max-w-[600px] flex-wrap gap-2">
            {REGIONS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={entry.id === region}
                className="markets-area"
                onClick={() => showArea(entry.id)}
              >
                {t.areas[AREA_KEY[entry.id]]}
              </button>
            ))}
          </div>
          <ul
            className="mt-4 flex max-w-[600px] flex-wrap gap-2"
            role="tabpanel"
            aria-label={t.areas[AREA_KEY[region]]}
            onMouseLeave={() => setPaused(false)}
          >
            {list.map((market, i) => (
              <li key={market.code}>
                <button
                  type="button"
                  className="chip chip-compact"
                  data-active={market.key === active?.key}
                  onMouseEnter={() => choose(i)}
                  onFocus={() => choose(i)}
                  onClick={() => choose(i)}
                  onBlur={() => setPaused(false)}
                >
                  <Flag code={market.code} size={20} />
                  {market.name}
                </button>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
