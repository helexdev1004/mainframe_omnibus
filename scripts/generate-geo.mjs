// Builds the compact dot masks used by the hero globe, the Europe map and the
// country shapes on the wave cards.
// Output is committed to src/data, so this only needs re-running when the
// dot density or the list of markets changes:  npm run geo
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { feature } from "topojson-client";
import {
  geoArea,
  geoAzimuthalEqualArea,
  geoBounds,
  geoCentroid,
  geoContains,
  geoDistance,
} from "d3-geo";

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, "src/data");
mkdirSync(outDir, { recursive: true });

const load = (file) =>
  JSON.parse(readFileSync(require.resolve(`world-atlas/${file}`), "utf8"));

/* ------------------------------------------------------------------ */
/* The markets the omnibus runs in – the single source for the site.   */
/* It feeds the globe's highlight, the area maps and the lists in the  */
/* Markets section (which reads them back from markets.json and        */
/* regions.json).                                                      */
/*                                                                     */
/* To add a market: add a line here, add its flag to                   */
/* src/components/Flag.tsx and its fieldwork language to                */
/* src/platform/core/markets.ts, then run `npm run geo`.               */
/*                                                                     */
/* code: ISO 3166-1 alpha-2 (also the flag's name) · iso: the numeric  */
/* code world-atlas uses · at: the capital as [longitude, latitude] ·  */
/* region: which area map it is on (see REGIONS below)                 */
/* ------------------------------------------------------------------ */
const EUROPE = [
  { code: "at", iso: 40, name: "Austria", capital: "Vienna", at: [16.37, 48.21] },
  { code: "be", iso: 56, name: "Belgium", capital: "Brussels", at: [4.35, 50.85] },
  { code: "bg", iso: 100, name: "Bulgaria", capital: "Sofia", at: [23.32, 42.7] },
  { code: "hr", iso: 191, name: "Croatia", capital: "Zagreb", at: [15.98, 45.81] },
  { code: "cz", iso: 203, name: "Czech Republic", capital: "Prague", at: [14.42, 50.08] },
  { code: "dk", iso: 208, name: "Denmark", capital: "Copenhagen", at: [12.57, 55.68] },
  { code: "ee", iso: 233, name: "Estonia", capital: "Tallinn", at: [24.75, 59.44] },
  { code: "fi", iso: 246, name: "Finland", capital: "Helsinki", at: [24.94, 60.17] },
  { code: "fr", iso: 250, name: "France", capital: "Paris", at: [2.35, 48.86] },
  { code: "de", iso: 276, name: "Germany", capital: "Berlin", at: [13.4, 52.52] },
  { code: "gr", iso: 300, name: "Greece", capital: "Athens", at: [23.73, 37.98] },
  { code: "hu", iso: 348, name: "Hungary", capital: "Budapest", at: [19.04, 47.5] },
  { code: "ie", iso: 372, name: "Ireland", capital: "Dublin", at: [-6.26, 53.35] },
  { code: "it", iso: 380, name: "Italy", capital: "Rome", at: [12.5, 41.9] },
  { code: "lv", iso: 428, name: "Latvia", capital: "Riga", at: [24.11, 56.95] },
  { code: "lt", iso: 440, name: "Lithuania", capital: "Vilnius", at: [25.28, 54.69] },
  { code: "nl", iso: 528, name: "Netherlands", capital: "Amsterdam", at: [4.9, 52.37] },
  { code: "no", iso: 578, name: "Norway", capital: "Oslo", at: [10.75, 59.91] },
  { code: "pl", iso: 616, name: "Poland", capital: "Warsaw", at: [21.01, 52.23] },
  { code: "pt", iso: 620, name: "Portugal", capital: "Lisbon", at: [-9.14, 38.72] },
  { code: "ro", iso: 642, name: "Romania", capital: "Bucharest", at: [26.1, 44.43] },
  { code: "rs", iso: 688, name: "Serbia", capital: "Belgrade", at: [20.46, 44.79] },
  { code: "sk", iso: 703, name: "Slovakia", capital: "Bratislava", at: [17.11, 48.15] },
  { code: "si", iso: 705, name: "Slovenia", capital: "Ljubljana", at: [14.51, 46.06] },
  { code: "es", iso: 724, name: "Spain", capital: "Madrid", at: [-3.7, 40.42] },
  { code: "se", iso: 752, name: "Sweden", capital: "Stockholm", at: [18.07, 59.33] },
  { code: "ch", iso: 756, name: "Switzerland", capital: "Bern", at: [7.45, 46.95] },
  { code: "tr", iso: 792, name: "Turkey", capital: "Ankara", at: [32.86, 39.93] },
  { code: "gb", iso: 826, name: "United Kingdom", capital: "London", at: [-0.13, 51.51] },
].map((market) => ({ ...market, region: "europe" }));

// added December 2026, at the client's request
const NORTH_AMERICA = [
  { code: "ca", iso: 124, name: "Canada", capital: "Ottawa", at: [-75.7, 45.42] },
  { code: "us", iso: 840, name: "United States", capital: "Washington", at: [-77.04, 38.91] },
  { code: "mx", iso: 484, name: "Mexico", capital: "Mexico City", at: [-99.13, 19.43] },
].map((market) => ({ ...market, region: "north-america" }));

const SOUTH_AMERICA = [
  { code: "br", iso: 76, name: "Brazil", capital: "Brasília", at: [-47.88, -15.79] },
  { code: "ar", iso: 32, name: "Argentina", capital: "Buenos Aires", at: [-58.38, -34.6] },
  { code: "co", iso: 170, name: "Colombia", capital: "Bogotá", at: [-74.07, 4.71] },
  { code: "pe", iso: 604, name: "Peru", capital: "Lima", at: [-77.04, -12.05] },
  { code: "cl", iso: 152, name: "Chile", capital: "Santiago", at: [-70.67, -33.45] },
].map((market) => ({ ...market, region: "south-america" }));

const ASIA_PACIFIC = [
  { code: "au", iso: 36, name: "Australia", capital: "Canberra", at: [149.13, -35.28] },
  { code: "in", iso: 356, name: "India", capital: "New Delhi", at: [77.21, 28.61] },
  { code: "jp", iso: 392, name: "Japan", capital: "Tokyo", at: [139.69, 35.69] },
  { code: "kr", iso: 410, name: "South Korea", capital: "Seoul", at: [126.98, 37.57] },
  { code: "my", iso: 458, name: "Malaysia", capital: "Kuala Lumpur", at: [101.69, 3.14] },
  { code: "vn", iso: 704, name: "Vietnam", capital: "Hanoi", at: [105.85, 21.03] },
  { code: "th", iso: 764, name: "Thailand", capital: "Bangkok", at: [100.5, 13.76] },
  { code: "id", iso: 360, name: "Indonesia", capital: "Jakarta", at: [106.85, -6.21] },
].map((market) => ({ ...market, region: "asia-pacific" }));

const MARKETS = [...EUROPE, ...NORTH_AMERICA, ...SOUTH_AMERICA, ...ASIA_PACIFIC];

// One character per market in the area masks: A–Z, then a–z.
const KEYS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
if (MARKETS.length > KEYS.length) throw new Error("More markets than mask keys");
MARKETS.forEach((market, index) => (market.key = KEYS[index]));

const MARKET_BY_ISO = new Map(MARKETS.map((market) => [market.iso, market]));
// world-atlas names that differ from ours, for features without a numeric id
const MARKET_BY_NAME = new Map(MARKETS.map((market) => [market.name, market]));
MARKET_BY_NAME.set("Czechia", MARKET_BY_ISO.get(203));
MARKET_BY_NAME.set("Türkiye", MARKET_BY_ISO.get(792));

// Keeps European markets' overseas territories and Svalbard out of the highlight.
const inEurope = (lat) => lat > 34 && lat < 72;
const lit = (market, lat) => market.region !== "europe" || inEurope(lat);

function indexCountries(topology) {
  return feature(topology, topology.objects.countries).features.map((f) => {
    const name = f.properties?.name ?? "";
    return {
      f,
      name,
      market: MARKET_BY_ISO.get(Number(f.id)) ?? MARKET_BY_NAME.get(name) ?? null,
      bounds: geoBounds(f),
    };
  });
}

function inBounds([[w, s], [e, n]], lon, lat) {
  if (lat < s || lat > n) return false;
  return w <= e ? lon >= w && lon <= e : lon >= w || lon <= e;
}

function countryAt(countries, lon, lat) {
  for (const c of countries) {
    if (inBounds(c.bounds, lon, lat) && geoContains(c.f, [lon, lat])) return c;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Globe: latitude rings, each a string of 0 (sea) 1 (land) 2 (market) */
/* ------------------------------------------------------------------ */
function buildGlobe() {
  const RINGS = 150;
  const countries = indexCountries(load("countries-110m.json"));
  const rows = [];
  let land = 0;
  let market = 0;
  let total = 0;

  for (let i = 0; i < RINGS; i++) {
    const lat = -90 + ((i + 0.5) * 180) / RINGS;
    const n = Math.max(
      1,
      Math.round(Math.cos((lat * Math.PI) / 180) * RINGS * 2),
    );
    let row = "";
    for (let j = 0; j < n; j++) {
      const lon = -180 + ((j + 0.5) * 360) / n;
      const hit = countryAt(countries, lon, lat);
      total++;
      if (!hit) row += "0";
      else {
        land++;
        if (hit.market && lit(hit.market, lat)) {
          market++;
          row += "2";
        } else row += "1";
      }
    }
    rows.push(row);
  }

  writeFileSync(
    resolve(outDir, "globe.json"),
    JSON.stringify({ rings: RINGS, rows }),
  );
  console.log(
    `globe.json   ${land} land dots of ${total} (${RINGS} rings), ${market} in a market`,
  );
}

/* ------------------------------------------------------------------ */
/* Area maps: for each area, a projected dot grid, one character per   */
/* cell. "." sea · "," neighbouring land, kept as faint context ·      */
/* "-" European land outside the market list (Europe only) · a letter  */
/* = that market. Each area is drawn around its own centre, so that a  */
/* market is as easy to point at in Asia as in Europe.                 */
/* ------------------------------------------------------------------ */
const REGIONS = [
  {
    id: "europe",
    w: 104,
    h: 74,
    rotate: [-16, -52],
    // the outline the map is fitted to: [longitude, latitude]
    frame: [
      [-9.6, 36.9], [-9.4, 43.2], [-10.6, 52],
      [14, 68.6], [25.7, 71.2],
      [44.9, 39.6], [44, 37.2],
      [33, 35.9], [24, 34.8], [12, 36.5], [-5.6, 35.9],
    ],
    // land outside Europe, kept faint; other European land is "-"
    neighbours: new Set([
      "Morocco", "Algeria", "Tunisia", "Libya", "Egypt", "Syria", "Iraq", "Iran",
      "Lebanon", "Israel", "Jordan", "Saudi Arabia", "Palestine", "Kuwait",
      "Kazakhstan", "Georgia", "Armenia", "Azerbaijan", "Greenland",
      "W. Sahara", "Turkmenistan", "Uzbekistan",
      // kept as faint context so the eastern edge doesn't read as a solid block
      "Russia",
    ]),
  },
  {
    id: "north-america",
    w: 104,
    h: 80,
    rotate: [100, -45],
    frame: [
      [-125, 48.5], [-124.2, 40], [-117.1, 32.5], [-109.9, 22.9], [-92.2, 14.6],
      [-86.7, 21.2], [-80.2, 25.4], [-75.5, 35.2], [-67, 44.6], [-52.7, 47.5],
      [-61, 58], [-78, 62.5], [-95, 69], [-120, 69.5], [-139, 60],
    ],
  },
  {
    id: "south-america",
    w: 76,
    h: 96,
    rotate: [62, 20],
    frame: [
      [-81.3, -4.6], [-79.5, 1], [-77.3, 8.5], [-71.6, 12.4], [-61, 10.7],
      [-50.5, 1.5], [-34.8, -7.2], [-39.2, -17], [-48.6, -28.2], [-57.6, -38.2],
      [-65.1, -55], [-74.5, -52.5], [-73.7, -41], [-71.6, -30], [-70.3, -18.4],
    ],
  },
  {
    id: "asia-pacific",
    w: 112,
    h: 96,
    rotate: [-112, -4],
    frame: [
      [68.2, 23.6], [74.4, 35.5], [88.2, 27.5], [97.4, 28.2], [121.5, 39.5],
      [129.6, 42.5], [141.9, 45.5], [145.8, 43.4], [141.2, 35.6], [130.6, 31.2],
      [150.2, -5.5], [153.6, -28.2], [150.9, -34.2], [147.8, -43.6], [115, -34.6],
      [113.4, -22], [95.3, 5.6], [77.5, 8.1],
    ],
  },
];

function buildRegions() {
  const countries = indexCountries(load("countries-50m.json"));
  const regions = [];
  let warnings = 0;

  for (const region of REGIONS) {
    const { id, w: W, h: H } = region;
    const projection = geoAzimuthalEqualArea()
      .rotate(region.rotate)
      .fitExtent([[1.5, 1.5], [W - 1.5, H - 1.5]], { type: "MultiPoint", coordinates: region.frame });
    const mine = MARKETS.filter((market) => market.region === id);

    const rows = [];
    const cells = new Map(mine.map((market) => [market.key, 0]));
    let dots = 0;
    for (let y = 0; y < H; y++) {
      let row = "";
      for (let x = 0; x < W; x++) {
        const ll = projection.invert([x + 0.5, y + 0.5]);
        const hit = ll ? countryAt(countries, ll[0], ll[1]) : null;
        if (!hit) row += ".";
        else {
          dots++;
          if (hit.market && hit.market.region === id && lit(hit.market, ll[1])) {
            row += hit.market.key;
            cells.set(hit.market.key, cells.get(hit.market.key) + 1);
          } else if (id === "europe") row += region.neighbours.has(hit.name) ? "," : "-";
          else row += ",";
        }
      }
      rows.push(row);
    }

    const markets = mine.map(({ key, at }) => {
      const [x, y] = projection(at);
      return { key, x: +x.toFixed(2), y: +y.toFixed(2) };
    });
    regions.push({ id, w: W, h: H, rows, markets });

    console.log(`${id.padEnd(14)} ${dots} land dots on a ${W}×${H} grid`);
    console.log(`  ${mine.map((market) => `${market.code} ${cells.get(market.key)}`).join(" · ")}`);
    const empty = mine.filter((market) => cells.get(market.key) === 0);
    if (empty.length) {
      warnings++;
      console.warn(`  No dots on the map for: ${empty.map((market) => market.name).join(", ")}`);
    }
  }

  writeFileSync(resolve(outDir, "regions.json"), JSON.stringify({ regions }));
  writeFileSync(
    resolve(outDir, "markets.json"),
    JSON.stringify({
      markets: MARKETS.map(({ key, code, name, capital, region }) => ({ key, code, name, capital, region })),
    }),
  );
  console.log(`regions.json, markets.json  ${MARKETS.length} markets in ${REGIONS.length} areas`);
  if (warnings) process.exitCode = 1;
}

/* ------------------------------------------------------------------ */
/* Shapes: every market drawn on its own small grid, so that a small   */
/* country is as recognisable as a large one (on the shared Europe     */
/* grid, Slovenia is seven dots). "#" land · "." empty                 */
/* ------------------------------------------------------------------ */

/**
 * A country without its overseas territories and far-flung specks: a
 * European market's part in Europe; elsewhere the main landmass and what
 * lies near it (the United States without Alaska and Hawaii, Indonesia
 * with all its main islands).
 */
function mainPart(f, market) {
  const polygons =
    f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const parts = polygons.map((coordinates) => {
    const polygon = { type: "Polygon", coordinates };
    return { coordinates, area: geoArea(polygon), centroid: geoCentroid(polygon) };
  });
  const main = parts.reduce((a, b) => (b.area > a.area ? b : a));
  const kept = parts.filter((part) => {
    const [lon, lat] = part.centroid;
    const distance = geoDistance(part.centroid, main.centroid);
    if (market.region === "europe" && (!inEurope(lat) || lon < -12 || lon > 46)) return false;
    // far away and much smaller: Alaska, Hawaii, Easter Island
    if (market.region !== "europe" && distance > 0.5 && part.area < main.area * 0.3) return false;
    // Jan Mayen or Shetland would only shrink the drawing of the mainland
    return part.area > main.area * 0.01 || distance < 0.1;
  });
  return {
    type: "Feature",
    geometry: { type: "MultiPolygon", coordinates: kept.map((part) => part.coordinates) },
  };
}

function buildShapes() {
  const SIZE = 17; // cells along a shape's longer side
  const SAMPLES = [1 / 6, 1 / 2, 5 / 6]; // 3×3 probes per cell
  const countries = indexCountries(load("countries-50m.json"));
  const shapes = {};

  for (const market of MARKETS) {
    const country = countries.find((entry) => entry.market === market);
    if (!country) throw new Error(`No map data for ${market.name}`);
    const land = mainPart(country.f, market);
    const [lon, lat] = geoCentroid(land);
    const projection = geoAzimuthalEqualArea()
      .rotate([-lon, -lat])
      .fitExtent([[0, 0], [SIZE, SIZE]], land);

    // A cell is land when at least a third of it is: keeps narrow coasts
    // (Norway, Croatia) connected without fattening everything else.
    const grid = [];
    for (let y = 0; y < SIZE; y++) {
      let row = "";
      for (let x = 0; x < SIZE; x++) {
        let hits = 0;
        for (const dy of SAMPLES) {
          for (const dx of SAMPLES) {
            const point = projection.invert([x + dx, y + dy]);
            if (point && geoContains(land, point)) hits++;
          }
        }
        row += hits >= 3 ? "#" : ".";
      }
      grid.push(row);
    }

    // trim the empty margin
    const filledRows = grid.map((row) => row.includes("#"));
    const top = filledRows.indexOf(true);
    const bottom = filledRows.lastIndexOf(true);
    const columns = [...Array(SIZE).keys()].filter((x) => grid.some((row) => row[x] === "#"));
    const left = columns[0];
    const right = columns[columns.length - 1];
    const [cx, cy] = projection(market.at);

    shapes[market.code] = {
      rows: grid.slice(top, bottom + 1).map((row) => row.slice(left, right + 1)),
      capital: { x: +(cx - left).toFixed(2), y: +(cy - top).toFixed(2) },
    };
  }

  writeFileSync(resolve(outDir, "market-shapes.json"), JSON.stringify(shapes));
  console.log(`market-shapes.json  ${Object.keys(shapes).length} shapes, up to ${SIZE} cells across`);
  return shapes;
}

buildGlobe();
buildRegions();
const shapes = buildShapes();
if (process.argv.includes("--preview")) {
  for (const [code, shape] of Object.entries(shapes)) {
    console.log(`\n${code}  capital at ${shape.capital.x}, ${shape.capital.y}\n${shape.rows.join("\n")}`);
  }
}