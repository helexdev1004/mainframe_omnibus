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
/* It feeds the globe's highlight, the Europe map and the list in the  */
/* Markets section (which reads it back from europe.json).             */
/*                                                                     */
/* To add a market: add a line here, add its flag to                   */
/* src/components/Flag.tsx, then run `npm run geo`.                    */
/*                                                                     */
/* code: ISO 3166-1 alpha-2 (also the flag's name) · iso: the numeric  */
/* code world-atlas uses · at: the capital as [longitude, latitude]    */
/* ------------------------------------------------------------------ */
const MARKETS = [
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
];

// One character per market in the Europe mask: A–Z, then a–z.
const KEYS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
if (MARKETS.length > KEYS.length) throw new Error("More markets than mask keys");
MARKETS.forEach((market, index) => (market.key = KEYS[index]));

const MARKET_BY_ISO = new Map(MARKETS.map((market) => [market.iso, market]));
// world-atlas names that differ from ours, for features without a numeric id
const MARKET_BY_NAME = new Map(MARKETS.map((market) => [market.name, market]));
MARKET_BY_NAME.set("Czechia", MARKET_BY_ISO.get(203));
MARKET_BY_NAME.set("Türkiye", MARKET_BY_ISO.get(792));

// Keeps overseas territories and Svalbard out of the highlight.
const inEurope = (lat) => lat > 34 && lat < 72;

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
        if (hit.market && inEurope(lat)) {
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
/* Europe: a projected dot grid, one character per cell.               */
/* "." sea · "," neighbouring land, kept as faint context ·            */
/* "-" European land outside the market list · a letter = that market  */
/* ------------------------------------------------------------------ */
function buildEurope() {
  const W = 104;
  const H = 74;
  const countries = indexCountries(load("countries-50m.json"));

  const NEIGHBOURS = new Set([
    "Morocco", "Algeria", "Tunisia", "Libya", "Egypt", "Syria", "Iraq", "Iran",
    "Lebanon", "Israel", "Jordan", "Saudi Arabia", "Palestine", "Kuwait",
    "Kazakhstan", "Georgia", "Armenia", "Azerbaijan", "Greenland",
    "W. Sahara", "Turkmenistan", "Uzbekistan",
    // kept as faint context so the eastern edge doesn't read as a solid block
    "Russia",
  ]);

  const frame = {
    type: "MultiPoint",
    coordinates: [
      [-9.6, 36.9], [-9.4, 43.2], [-10.6, 52],
      [14, 68.6], [25.7, 71.2],
      [44.9, 39.6], [44, 37.2],
      [33, 35.9], [24, 34.8], [12, 36.5], [-5.6, 35.9],
    ],
  };
  const projection = geoAzimuthalEqualArea()
    .rotate([-16, -52])
    .fitExtent([[1.5, 1.5], [W - 1.5, H - 1.5]], frame);

  const rows = [];
  const cells = new Map(MARKETS.map((market) => [market.key, 0]));
  let dots = 0;
  for (let y = 0; y < H; y++) {
    let row = "";
    for (let x = 0; x < W; x++) {
      const ll = projection.invert([x + 0.5, y + 0.5]);
      const hit = ll ? countryAt(countries, ll[0], ll[1]) : null;
      if (!hit) row += ".";
      else {
        dots++;
        if (hit.market && inEurope(ll[1])) {
          row += hit.market.key;
          cells.set(hit.market.key, cells.get(hit.market.key) + 1);
        } else row += NEIGHBOURS.has(hit.name) ? "," : "-";
      }
    }
    rows.push(row);
  }

  const markets = MARKETS.map(({ key, code, name, capital, at }) => {
    const [x, y] = projection(at);
    return { key, code, name, capital, x: +x.toFixed(2), y: +y.toFixed(2) };
  });

  writeFileSync(
    resolve(outDir, "europe.json"),
    JSON.stringify({ w: W, h: H, rows, markets }),
  );
  console.log(`europe.json  ${dots} land dots on a ${W}×${H} grid`);
  console.log(
    MARKETS.map((market) => `${market.code} ${cells.get(market.key)}`).join(" · "),
  );
  const empty = MARKETS.filter((market) => cells.get(market.key) === 0);
  if (empty.length) {
    console.warn(
      `No dots on the map for: ${empty.map((market) => market.name).join(", ")}`,
    );
  }
}

/* ------------------------------------------------------------------ */
/* Shapes: every market drawn on its own small grid, so that a small   */
/* country is as recognisable as a large one (on the shared Europe     */
/* grid, Slovenia is seven dots). "#" land · "." empty                 */
/* ------------------------------------------------------------------ */

/** A country without its overseas territories and far-flung specks. */
function europeanPart(f) {
  const polygons =
    f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const parts = polygons.map((coordinates) => {
    const polygon = { type: "Polygon", coordinates };
    return { coordinates, area: geoArea(polygon), centroid: geoCentroid(polygon) };
  });
  const main = parts.reduce((a, b) => (b.area > a.area ? b : a));
  const kept = parts.filter((part) => {
    const [lon, lat] = part.centroid;
    if (!inEurope(lat) || lon < -12 || lon > 46) return false;
    // Jan Mayen or Shetland would only shrink the drawing of the mainland
    return part.area > main.area * 0.01 || geoDistance(part.centroid, main.centroid) < 0.1;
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
    const land = europeanPart(country.f);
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
buildEurope();
const shapes = buildShapes();
if (process.argv.includes("--preview")) {
  for (const [code, shape] of Object.entries(shapes)) {
    console.log(`\n${code}  capital at ${shape.capital.x}, ${shape.capital.y}\n${shape.rows.join("\n")}`);
  }
}