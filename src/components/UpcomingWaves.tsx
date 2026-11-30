import europe from "@/data/europe.json";
import shapes from "@/data/market-shapes.json";
import Flag from "./Flag";
import { ArrowRight, People, Rosette } from "./Icons";
import Reveal from "./Reveal";

type Wave = {
  /** the market's ISO code, as listed in scripts/generate-geo.mjs */
  code: string;
  country: string;
  type: "Free" | "Standard";
};

/** A wave in one of the markets; the country's name comes from the market list. */
function waveIn(code: string, type: Wave["type"]): Wave {
  const market = europe.markets.find((entry) => entry.code === code);
  if (!market) throw new Error(`Unknown market "${code}" – see scripts/generate-geo.mjs`);
  return { code, country: market.name, type };
}

// Sample schedule, grouped by month. Each month is a SELECTION: waves can run
// in any market, so every month ends with a "more markets" link rather than
// reading as a complete list. The very first wave is shown as "next".
const SCHEDULE: { month: string; year: string; waves: Wave[] }[] = [
  {
    month: "December",
    year: "2026",
    waves: [waveIn("fr", "Free"), waveIn("de", "Standard")],
  },
  {
    month: "January",
    year: "2027",
    waves: [
      waveIn("cz", "Free"),
      waveIn("es", "Standard"),
      waveIn("sk", "Free"),
      waveIn("hr", "Standard"),
    ],
  },
  {
    month: "February",
    year: "2027",
    waves: [
      waveIn("it", "Free"),
      waveIn("pl", "Free"),
      waveIn("nl", "Standard"),
      waveIn("se", "Standard"),
    ],
  },
];

type Shape = { rows: string[]; capital: { x: number; y: number } };

/** A market's own dot grid, built by scripts/generate-geo.mjs. */
function countryShape(code: string) {
  const shape = (shapes as Record<string, Shape>)[code];
  if (!shape) throw new Error(`No shape for market "${code}" – run npm run geo`);
  const cells: [number, number][] = [];
  shape.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === "#") cells.push([x, y]);
  });
  return { cells, width: shape.rows[0].length, height: shape.rows.length, capital: shape.capital };
}

/**
 * A country drawn in the site's dot-matrix language. Each dot gets a darker
 * copy just below it, which reads as a raised stud; the capital is marked.
 * Vector, so it is sharp at any size. Every shape is about the same number
 * of cells across, so the dots are the same size from card to card.
 */
function CountryDots({ code, tone }: { code: string; tone: "ink" | "sun" }) {
  const shape = countryShape(code);
  const dot = tone === "sun" ? "#ffe500" : "#1b1b1b";
  const under = tone === "sun" ? "#7a6700" : "rgb(27 27 27 / 0.22)";

  return (
    <svg
      // the margin leaves room for the ring around a capital on the border
      viewBox={`-2 -2 ${shape.width + 4} ${shape.height + 4.4}`}
      className="wave-dots"
      aria-hidden
    >
      <g fill={under}>
        {shape.cells.map(([x, y]) => (
          <circle key={`${x},${y}`} cx={x + 0.6} cy={y + 0.82} r={0.36} />
        ))}
      </g>
      <g fill={dot}>
        {shape.cells.map(([x, y]) => (
          <circle key={`${x},${y}`} cx={x + 0.5} cy={y + 0.5} r={0.36} />
        ))}
      </g>
      {shape.capital && (
        <g>
          <circle
            cx={shape.capital.x}
            cy={shape.capital.y}
            r={2.1}
            fill={tone === "sun" ? "rgb(255 255 255 / 0.2)" : "rgb(255 229 0 / 0.55)"}
          />
          <circle
            cx={shape.capital.x}
            cy={shape.capital.y}
            r={0.9}
            fill={tone === "sun" ? "#fff" : "#ffe500"}
            stroke={tone === "sun" ? "none" : "#141414"}
            strokeWidth={0.3}
          />
        </g>
      )}
    </svg>
  );
}

/** The next wave: a dark card led by the country's dot map. */
function FeaturedWave({ wave, when }: { wave: Wave; when: string }) {
  return (
    <article className="wave-card wave-card-featured">
      <div className="flex items-center justify-between">
        <p className="wave-label">Next wave</p>
        <span className="wave-type" data-type={wave.type}>
          {wave.type}
        </span>
      </div>

      <div className="wave-feature-body">
        <div className="wave-feature-map">
          <CountryDots code={wave.code} tone="sun" />
        </div>
        <div className="min-w-0">
          <span className="wave-coin">
            <Flag code={wave.code} size={46} />
          </span>
          <h3 className="wave-feature-name">{wave.country}</h3>
          <p className="mt-1.5 text-[14px] font-semibold text-white/60">{when}</p>
        </div>
      </div>

      <div className="wave-feature-facts">
        <p className="wave-fact">
          <People size={16} strokeWidth={1.9} />
          1,000 interviews
        </p>
        <p className="wave-fact">
          <Rosette size={16} strokeWidth={1.9} />
          Nationally representative
        </p>
      </div>

      <a
        href="#"
        aria-label={`Book the ${when} wave in ${wave.country}`}
        className="btn btn-sun h-12 w-full text-[15.5px]"
      >
        Book now
        <ArrowRight size={18} />
      </a>
    </article>
  );
}

/** Any other wave: a compact card, so a month can hold several. */
function WaveCard({ wave, when }: { wave: Wave; when: string }) {
  return (
    <article className="wave-card wave-row">
      <div className="wave-thumb">
        <CountryDots code={wave.code} tone="ink" />
        <span className="wave-coin wave-thumb-flag">
          <Flag code={wave.code} size={26} />
        </span>
      </div>
      <h3 className="wave-name">{wave.country}</h3>
      <span className="wave-type" data-type={wave.type}>
        {wave.type}
      </span>
      <p className="wave-fact wave-fact-rep">
        <Rosette size={15} strokeWidth={1.9} />
        Nationally representative
      </p>
      <p className="wave-fact wave-fact-n">
        <People size={15} strokeWidth={1.9} />
        1,000 interviews
      </p>
      <a
        href="#"
        aria-label={`Book the ${when} wave in ${wave.country}`}
        className="btn btn-sun wave-book"
      >
        Book now
        <ArrowRight size={15} />
      </a>
    </article>
  );
}

export default function UpcomingWaves() {
  return (
    <section
      id="waves"
      className="relative z-20 -mt-10 overflow-hidden rounded-t-[36px] bg-cream sm:rounded-t-[44px]"
    >
      <div aria-hidden className="waves-glow" />

      <div className="relative mx-auto max-w-[1320px] px-5 pb-20 pt-16 sm:px-8 sm:pt-20 lg:px-10 lg:pb-24 lg:pt-24">
        <Reveal className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)] lg:items-end lg:gap-16">
          <div>
            <span className="block h-1.5 w-9 rounded-full bg-sun" />
            <h2 className="display mt-6 text-[clamp(2.4rem,3.9vw,3.6rem)]">
              Upcoming omnibus waves
            </h2>
          </div>
          <div>
            <p className="text-[17.5px] leading-[1.55] text-stone">
              Join our next waves to get fast, reliable consumer insights in
              your target markets. Each month covers a different set of
              countries; here is a selection.
            </p>
            <a
              href="#"
              className="group mt-5 inline-flex items-center gap-3 text-[16px] font-bold text-[#141414]"
            >
              <span className="border-b-2 border-[#141414] pb-0.5 transition-colors duration-300 group-hover:border-sun-deep">
                View full omnibus schedule
              </span>
              <ArrowRight
                size={18}
                className="transition-transform duration-500 group-hover:translate-x-1.5"
              />
            </a>
          </div>
        </Reveal>

        {/* one column per month, read left to right */}
        <div className="mt-12 grid gap-12 lg:mt-14 min-[1180px]:grid-cols-3 min-[1180px]:gap-7">
          {SCHEDULE.map((group, index) => {
            const when = `${group.month} ${group.year}`;
            return (
              <Reveal key={when} delay={index * 0.1} className="waves-month">
                <header className="waves-month-head" data-next={index === 0 || undefined}>
                  <span className="waves-month-dot" />
                  <span className="waves-month-name">{group.month}</span>
                  <span className="waves-month-year">{group.year}</span>
                  <span className="waves-month-line" />
                </header>
                <ul className="waves-month-list" data-lead={index === 0 || undefined}>
                  {group.waves.map((wave, position) => {
                    const featured = index === 0 && position === 0;
                    return (
                      <li
                        key={wave.code}
                        className="wave-slot"
                        data-featured={featured || undefined}
                      >
                        {featured ? (
                          <FeaturedWave wave={wave} when={when} />
                        ) : (
                          <WaveCard wave={wave} when={when} />
                        )}
                      </li>
                    );
                  })}

                  {/* the month goes on: what is shown is never the whole list */}
                  <li className="wave-more-slot">
                    <a href="#" className="wave-more">
                      <span aria-hidden className="wave-more-plus">
                        +
                      </span>
                      <span>
                        More markets in {group.month}
                        <small>See every wave this month</small>
                      </span>
                      <ArrowRight size={17} />
                    </a>
                  </li>
                </ul>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
