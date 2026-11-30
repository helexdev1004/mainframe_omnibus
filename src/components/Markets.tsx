"use client";

import { useEffect, useState } from "react";
import europe from "@/data/europe.json";
import EuropeMap from "./EuropeMap";
import Flag from "./Flag";
import Reveal from "./Reveal";

// Every market the omnibus runs in, A–Z. The list is maintained in
// scripts/generate-geo.mjs and arrives here through europe.json.
const MARKETS = europe.markets;

export default function Markets() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Tour the markets until someone points at one.
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(
      () => setIndex((value) => (value + 1) % MARKETS.length),
      2600,
    );
    return () => window.clearInterval(timer);
  }, [paused]);

  const active = MARKETS[index];
  const choose = (i: number) => {
    setPaused(true);
    setIndex(i);
  };

  return (
    <section
      id="markets"
      className="markets-bg relative isolate overflow-hidden text-white"
    >
      {/* Small screens read top to bottom: intro, map, list.
          Wide screens put the map beside the intro and the list. */}
      <div className="mx-auto grid max-w-[1320px] gap-x-4 gap-y-9 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:px-10 lg:py-24">
        <Reveal className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <p className="eyebrow">Markets</p>
          <h2 className="display mt-5 text-[clamp(2.4rem,3.9vw,3.6rem)]">
            Consumer insights
            <br />
            <em className="text-sun">across key markets.</em>
          </h2>
          <p className="mt-6 max-w-[500px] text-[18px] leading-[1.55] text-white/75">
            Our omnibus waves run in more than 20 markets across Europe. Run
            the same questions across multiple countries to compare, track and
            uncover meaningful differences between consumers.
          </p>
        </Reveal>

        <Reveal
          delay={0.15}
          className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:-mr-16 lg:self-center xl:-mr-24"
        >
          <EuropeMap active={active.key}>
            <div
              key={active.key}
              className="fade-up flex items-center gap-2.5 whitespace-nowrap rounded-full border border-white/15 bg-[#1b1b1d]/92 py-1.5 pl-1.5 pr-4 text-[13.5px] font-bold shadow-[0_18px_40px_-12px_rgb(0_0_0/0.9)]"
            >
              <Flag code={active.code} size={24} />
              {active.name}
              <span className="font-semibold text-white/55">· n = 1,000</span>
            </div>
          </EuropeMap>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-start-1 lg:row-start-2 lg:self-start">
          <p className="markets-list-label">Where the omnibus runs</p>
          <ul
            className="mt-4 flex max-w-[600px] flex-wrap gap-2"
            onMouseLeave={() => setPaused(false)}
          >
            {MARKETS.map((market, i) => (
              <li key={market.code}>
                <button
                  type="button"
                  className="chip chip-compact"
                  data-active={i === index}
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
