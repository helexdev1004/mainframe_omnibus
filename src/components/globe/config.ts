// Everything the two globe renderers (WebGL and Canvas 2D) have in common:
// scene constants, the geometry they both draw, and the per-frame state the
// controller hands them.
import globeData from "@/data/globe.json";

export type Vec3 = [number, number, number];

/* ------------------------------------------------------------------ */
/* Camera & pose                                                       */
/* ------------------------------------------------------------------ */
export const FOV = 30;
export const CAMERA_Z = 6.3;
export const HALF_FOV_TAN = Math.tan(((FOV / 2) * Math.PI) / 180);

// Leans the north toward the viewer a little: Europe sits high, yet São Paulo
// and Sydney still come round above the ribbons at the foot of the hero.
export const BASE_TILT = 0.3;
export const AXIS_LEAN = -0.16;
// Longitude facing the camera once assembled: the Atlantic, with Europe on
// the right and the Americas on the left, so the first flights cross it.
// The globe then turns the Americas, the Pacific and Asia into view.
export const BASE_SPIN = (18 * Math.PI) / 180;
export const AUTO_SPIN = 0.06; // rad/s, west → east like the real thing
export const INTRO_SECONDS = 3.2;
export const INTRO_SWING = 2.6; // radians the globe spins through while assembling

export const ATMOSPHERE = 1.3; // outer radius of the glow, in globe radii
export const DOT_RADIUS = 1.004;
export const DOT_SIZE = (Math.PI / globeData.rings) * 0.6; // world-space diameter
export const KEY_LIGHT: Vec3 = normalize([-0.42, 0.52, 0.74]); // view space

/* ------------------------------------------------------------------ */
/* Hub cities, the flights between them, and the orbit rings            */
/*                                                                     */
/* These cities only place the globe's beacons, flights and ripples:    */
/* a visual sample across the four areas, NOT the list of markets.      */
/* That list lives in scripts/generate-geo.mjs and lights every         */
/* market's dots.                                                      */
/* ------------------------------------------------------------------ */
// `code` is the city's market: where a flight lands, a label shows its flag
// and name (GlobeCanvas.tsx).
export const HUBS = [
  // Europe
  { lat: 51.51, lon: -0.13, code: "gb" }, // 0 London
  { lat: 48.86, lon: 2.35, code: "fr" }, // 1 Paris
  { lat: 52.52, lon: 13.4, code: "de" }, // 2 Berlin
  { lat: 40.42, lon: -3.7, code: "es" }, // 3 Madrid
  { lat: 41.9, lon: 12.5, code: "it" }, // 4 Rome
  { lat: 52.23, lon: 21.01, code: "pl" }, // 5 Warsaw
  { lat: 41.01, lon: 28.98, code: "tr" }, // 6 Istanbul
  // North America
  { lat: 43.65, lon: -79.38, code: "ca" }, // 7 Toronto
  { lat: 40.71, lon: -74.01, code: "us" }, // 8 New York
  { lat: 34.05, lon: -118.24, code: "us" }, // 9 Los Angeles
  { lat: 19.43, lon: -99.13, code: "mx" }, // 10 Mexico City
  // South America
  { lat: 4.71, lon: -74.07, code: "co" }, // 11 Bogotá
  { lat: -12.05, lon: -77.04, code: "pe" }, // 12 Lima
  { lat: -23.55, lon: -46.63, code: "br" }, // 13 São Paulo
  { lat: -33.45, lon: -70.67, code: "cl" }, // 14 Santiago
  { lat: -34.6, lon: -58.38, code: "ar" }, // 15 Buenos Aires
  // Asia-Pacific
  { lat: 19.08, lon: 72.88, code: "in" }, // 16 Mumbai
  { lat: 13.76, lon: 100.5, code: "th" }, // 17 Bangkok
  { lat: 3.14, lon: 101.69, code: "my" }, // 18 Kuala Lumpur
  { lat: -6.21, lon: 106.85, code: "id" }, // 19 Jakarta
  { lat: 37.57, lon: 126.98, code: "kr" }, // 20 Seoul
  { lat: 35.68, lon: 139.69, code: "jp" }, // 21 Tokyo
  { lat: -33.87, lon: 151.21, code: "au" }, // 22 Sydney
];
export const HUB_VECTORS: Vec3[] = HUBS.map((hub) => onSphere(hub.lat, hub.lon));

/**
 * The routes a flight can take: within each area, and between the areas,
 * most of them out of Europe. Flights run either way along a route.
 */
const ROUTE_PAIRS: [number, number][] = [
  // within Europe
  [0, 2], [1, 3], [1, 4], [2, 5], [4, 6], [0, 3], [5, 6],
  // Europe and the other areas
  [0, 8], [1, 7], [3, 10], [3, 13], [1, 15], [3, 11],
  [6, 16], [2, 17], [5, 20], [0, 21], [4, 18],
  // within the Americas and between them
  [8, 9], [9, 10], [7, 9], [10, 11], [8, 13], [9, 12],
  [11, 12], [13, 15], [14, 15], [12, 14], [11, 13],
  // within Asia-Pacific, and across the Pacific
  [16, 17], [17, 18], [18, 19], [20, 21], [21, 22], [19, 22], [17, 21], [16, 18],
  [9, 21],
];

export const ARC_STEPS = 48;

export const ROUTES = ROUTE_PAIRS.map(([from, to]) => {
  const angle = angleBetween(HUB_VECTORS[from], HUB_VECTORS[to]);
  return {
    from,
    to,
    angle,
    points: arcPoints(HUB_VECTORS[from], HUB_VECTORS[to], ARC_STEPS),
    /** length of the bright comet behind the head, as a share of the route */
    comet: Math.min(Math.max(0.42 / angle, 0.28), 0.9),
  };
});

/** How many flights are in the air at once. */
export const FLIGHT_SLOTS = 7;
/** Seconds a flight spends drawing on, resting at full length and drawing off. */
export const flightTiming = (angle: number) => {
  const grow = 1.25 + angle * 1.05;
  return { grow, hold: 1.7, shrink: grow * 0.8 };
};

/**
 * How a flight is drawn – the globe's first style of line, faint and fine:
 * a thin gold thread added to the scene as light, like the dots. At rest it
 * is barely there and it fades out towards the two cities; only the comet
 * running behind the head brightens it, to a pale gold, and a small spark
 * rides at the head. (The user preferred this to a bolder line with a dark
 * casing, which read more clearly over the land but looked heavy.)
 */
export const ARC_STYLE = {
  /** opacity of the thread away from the comet */
  base: 0.22,
  /** how much the comet adds to it at the head */
  comet: 0.9,
  /** the share of the route over which the thread fades in at each city */
  ends: 0.08,
  /** tube radius for the WebGL renderer, in globe radii */
  radius: 0.0027,
  /** stroke width for the Canvas 2D renderer, in CSS pixels */
  width: 1.2,
  /** world-space diameter and brightness of the spark at the head */
  spark: 0.11,
  sparkAlpha: 0.8,
};

export const BEACON_HALF = 0.062; // half-size of a hub beacon, in globe radii
export const beaconPhase = (index: number) => index * 0.37;

export const RIPPLE_SECONDS = 4.6;
export const RIPPLE_REACH = 1.3; // radians a ripple travels before it fades out

export const ORBITS = [
  { radius: 1.6, roll: -0.3, pitch: 1.3, speed: 0.05, base: 0.2, nodes: [0.02, 0.4, 0.69] },
  { radius: 1.38, roll: 0.44, pitch: 1.17, speed: -0.04, base: 0.16, nodes: [0.18, 0.61] },
  { radius: 1.72, roll: 1.02, pitch: 1.37, speed: 0.028, base: 0.07, nodes: [0.33] },
];
/** World-space diameter of the glowing node riding a ring. */
export const nodeSize = (indexOnRing: number) => (indexOnRing === 0 ? 0.17 : 0.13);

/* ------------------------------------------------------------------ */
/* Per-frame state                                                     */
/* ------------------------------------------------------------------ */
export type GlobeFrame = {
  time: number;
  /** 0 → 1 while the dots assemble */
  intro: number;
  /** 0 → 1 draw-on of the orbit rings */
  lines: number;
  /** 0 → 1 fade of beacons, arcs and sparks */
  fx: number;
  /** rotation about the globe's own axis */
  spin: number;
  tilt: number;
  /** pointer parallax, applied to the whole rig */
  parallaxX: number;
  parallaxY: number;
  /** vertical drift (world units) and scale of the whole rig */
  offsetY: number;
  scale: number;
  /** two travelling ripples: origin on the unit sphere + band shape */
  rippleOrigin: [Vec3, Vec3];
  /** [cos(radius), 1 / width, strength] – compared in cosine space */
  ripple: [Vec3, Vec3];
  /** flash of each hub beacon, 1 → 0 */
  ping: number[];
  /** one entry per flight slot */
  flights: Flight[];
  /** per ring: current roll and the 0–1 position of each node */
  orbits: { roll: number; heads: number[] }[];
  dustSpin: number;
  dustTip: number;
};

/**
 * A flight along one route. `tail` and `head` bound the part that is drawn,
 * from 0 at the city it left to 1 at the one it flies to.
 */
export type Flight = {
  /** index into ROUTES, or -1 while the slot is idle */
  route: number;
  /** true when it flies from the route's `to` city to its `from` city */
  reverse: boolean;
  tail: number;
  head: number;
  /** brightness of the comet and the spark at its head, 0–1 */
  glow: number;
};

export interface GlobeRenderer {
  readonly canvas: HTMLCanvasElement;
  /** `ratio` is device pixels per CSS pixel for the drawing buffer */
  resize(width: number, height: number, ratio: number): void;
  render(frame: GlobeFrame): void;
  dispose(): void;
}

/* ------------------------------------------------------------------ */
/* Shared geometry                                                     */
/* ------------------------------------------------------------------ */
export function normalize(v: Vec3): Vec3 {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

/** lon 0 faces +z (the camera), east is +x, north is +y */
export function onSphere(lat: number, lon: number, radius = 1): Vec3 {
  const phi = (lat * Math.PI) / 180;
  const lam = (lon * Math.PI) / 180;
  return [
    Math.cos(phi) * Math.sin(lam) * radius,
    Math.sin(phi) * radius,
    Math.cos(phi) * Math.cos(lam) * radius,
  ];
}

export type DotCloud = {
  count: number;
  /** resting place on the sphere, xyz */
  position: Float32Array;
  /** where each dot starts its intro flight, xyz */
  scatter: Float32Array;
  /** [random 0–1, kind] – kind: 0 sea · 1 land · 2 market */
  seed: Float32Array;
};

/** Expands the ring masks in globe.json into a point cloud. */
export function buildDots(includeSea: boolean): DotCloud {
  const { rings, rows } = globeData as { rings: number; rows: string[] };
  const keep = (kind: string) => includeSea || kind !== "0";
  let count = 0;
  for (const row of rows) for (const kind of row) if (keep(kind)) count++;

  const position = new Float32Array(count * 3);
  const scatter = new Float32Array(count * 3);
  const seed = new Float32Array(count * 2);
  let k = 0;
  rows.forEach((row, i) => {
    const lat = -90 + ((i + 0.5) * 180) / rings;
    for (let j = 0; j < row.length; j++) {
      if (!keep(row[j])) continue;
      const lon = -180 + ((j + 0.5) * 360) / row.length;
      const at = onSphere(lat, lon, DOT_RADIUS);
      position.set(at, k * 3);
      // a loose shell around the globe, roughly above where the dot will land
      const out = normalize([
        at[0] + (Math.random() - 0.5) * 1.2,
        at[1] + (Math.random() - 0.5) * 1.2,
        at[2] + (Math.random() - 0.5) * 1.2,
      ]);
      const distance = 1.3 + Math.random() * 1.5;
      scatter.set([out[0] * distance, out[1] * distance, out[2] * distance], k * 3);
      seed[k * 2] = Math.random();
      seed[k * 2 + 1] = row.charCodeAt(j) - 48;
      k++;
    }
  });
  return { count, position, scatter, seed };
}

/** The angle between two unit vectors, in radians. */
export function angleBetween(a: Vec3, b: Vec3) {
  return Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
}

/**
 * A great-circle flight between two surface points, lifted in the middle:
 * higher the further it goes, up to a ceiling so the longest ones stay close
 * to the globe. Points are evenly spaced along the way (slerp).
 */
export function arcPoints(from: Vec3, to: Vec3, steps: number): Vec3[] {
  const angle = angleBetween(from, to);
  const lift = Math.min(0.025 + angle * 0.26, 0.4);
  const sine = Math.sin(angle) || 1;
  const points: Vec3[] = [];
  for (let step = 0; step <= steps; step++) {
    const t = step / steps;
    const a = Math.sin((1 - t) * angle) / sine;
    const b = Math.sin(t * angle) / sine;
    const radius = 1.008 + Math.sin(Math.PI * t) * lift;
    points.push([
      (from[0] * a + to[0] * b) * radius,
      (from[1] * a + to[1] * b) * radius,
      (from[2] * a + to[2] * b) * radius,
    ]);
  }
  return points;
}

/** The point `u` (0–1) of the way along a flight's polyline. */
export function alongArc(points: Vec3[], u: number, out: Vec3 = [0, 0, 0]): Vec3 {
  const last = points.length - 1;
  const at = Math.min(Math.max(u, 0), 1) * last;
  const i = Math.min(Math.floor(at), last - 1);
  const f = at - i;
  const p = points[i];
  const q = points[i + 1];
  out[0] = p[0] + (q[0] - p[0]) * f;
  out[1] = p[1] + (q[1] - p[1]) * f;
  out[2] = p[2] + (q[2] - p[2]) * f;
  return out;
}

/**
 * Where a point on the globe's surface appears on screen, in CSS pixels of
 * a `width × height` stage, and how squarely it faces the camera (≤ 0 is the
 * far side). The same rotations as the renderers: spin, axial lean, tilt,
 * then the pointer parallax; then the rig's scale and drift, and perspective.
 */
export function screenOf(v: Vec3, frame: GlobeFrame, width: number, height: number) {
  let [x, y, z] = v;
  let c = Math.cos(frame.spin);
  let s = Math.sin(frame.spin);
  [x, z] = [c * x + s * z, -s * x + c * z];
  c = Math.cos(AXIS_LEAN);
  s = Math.sin(AXIS_LEAN);
  [x, y] = [c * x - s * y, s * x + c * y];
  c = Math.cos(frame.tilt);
  s = Math.sin(frame.tilt);
  [y, z] = [c * y - s * z, s * y + c * z];
  c = Math.cos(frame.parallaxY);
  s = Math.sin(frame.parallaxY);
  [x, z] = [c * x + s * z, -s * x + c * z];
  c = Math.cos(frame.parallaxX);
  s = Math.sin(frame.parallaxX);
  [y, z] = [c * y - s * z, s * y + c * z];
  const lift = 1.012 * frame.scale;
  const perspective = height / 2 / HALF_FOV_TAN / (CAMERA_Z - z * lift);
  return {
    x: width / 2 + x * lift * perspective,
    y: height / 2 - (y * lift + frame.offsetY) * perspective,
    facing: z,
  };
}

/**
 * Where a point on the unit sphere sits in view space, ignoring the pointer
 * parallax: z = how squarely it faces the camera (≤ 0 is the far side),
 * y = how high it is on the globe's face (1 = top edge, -1 = bottom edge).
 */
export function viewOf(v: Vec3, spin: number, tilt: number) {
  const x1 = Math.cos(spin) * v[0] + Math.sin(spin) * v[2];
  const z1 = -Math.sin(spin) * v[0] + Math.cos(spin) * v[2];
  const y2 = Math.sin(AXIS_LEAN) * x1 + Math.cos(AXIS_LEAN) * v[1];
  return {
    y: Math.cos(tilt) * y2 - Math.sin(tilt) * z1,
    z: Math.sin(tilt) * y2 + Math.cos(tilt) * z1,
  };
}

/**
 * A point on an orbit ring, in rig space (before parallax, scale and drift).
 * The ring lies in its own XY plane, pitched about X and then rolled about Z.
 */
export function orbitPoint(
  radius: number,
  pitch: number,
  roll: number,
  turn: number,
  out: Vec3 = [0, 0, 0],
): Vec3 {
  const angle = turn * Math.PI * 2;
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius * Math.cos(pitch);
  out[0] = x * Math.cos(roll) - y * Math.sin(roll);
  out[1] = x * Math.sin(roll) + y * Math.cos(roll);
  out[2] = Math.sin(angle) * radius * Math.sin(pitch);
  return out;
}

export type DustCloud = { count: number; position: Float32Array; spark: Float32Array };

/** Drifting motes. spark = [world-space diameter, alpha, twinkle seed] */
export function buildDust(count: number): DustCloud {
  const position = new Float32Array(count * 3);
  const spark = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const direction = normalize([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]);
    const distance = 1.4 + Math.random() * 1.5;
    position.set(direction.map((c) => c * distance), i * 3);
    spark.set(
      [0.014 + Math.random() * 0.03, 0.2 + Math.random() * 0.55, 0.2 + Math.random() * 1.8],
      i * 3,
    );
  }
  return { count, position, spark };
}

export const fract = (x: number) => x - Math.floor(x);
export const clamp = (x: number, lo: number, hi: number) => Math.min(Math.max(x, lo), hi);
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
