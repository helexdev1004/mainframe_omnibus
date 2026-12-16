"use client";

import { useEffect, useRef, useState } from "react";
import {
  AUTO_SPIN,
  BASE_SPIN,
  BASE_TILT,
  CAMERA_Z,
  HALF_FOV_TAN,
  FLIGHT_SLOTS,
  HUBS,
  HUB_VECTORS,
  INTRO_SECONDS,
  INTRO_SWING,
  ORBITS,
  RIPPLE_REACH,
  RIPPLE_SECONDS,
  ROUTES,
  clamp,
  flightTiming,
  fract,
  screenOf,
  smoothstep,
  viewOf,
  type Flight,
  type GlobeFrame,
  type GlobeRenderer,
} from "./config";
import Flag from "../Flag";
import { OVERLAY_EVENT } from "../overlay";
import { bakePlate } from "./plate";
import { createCanvasRenderer } from "./renderCanvas2d";

/**
 * True when the browser can draw WebGL on a real GPU. Without one (VMs,
 * remote desktops, blocklisted drivers) WebGL is emulated on the CPU and is
 * much slower than the Canvas 2D renderer, so that one is used instead.
 */
function hasHardwareWebGL() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|basic render|llvmpipe|softpipe|software|warp/i.test(name);
  } catch {
    return false;
  }
}

/**
 * Owns everything the two renderers share: the still of the glass sphere,
 * the intro, rotation with inertia, pointer and scroll response, the ripple
 * schedule, and the frame loop. Each frame it hands a GlobeFrame to whichever
 * renderer suits the machine.
 */
function createGlobe(wrap: HTMLDivElement, labelsRoot: HTMLElement | null, onReady: () => void) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = "position:absolute;inset:0;display:block;width:100%;height:100%;";
  let disposed = false;

  /* ---- the still: glass core + atmosphere, baked once per size ---- */
  let still: HTMLElement = document.createElement("canvas");
  still.style.cssText = `${layer}will-change:transform;`;
  wrap.append(still);

  /* ---- the live renderer ---- */
  let renderer: GlobeRenderer | null = null;
  let hardware = hasHardwareWebGL();
  let resolution = 1; // sheds itself if frames run long (see tick)
  let width = 0;
  let height = 0;
  let globeRadiusPx = 1;

  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);
  const applySize = () => renderer?.resize(width, height, pixelRatio() * resolution);

  const mount = (next: GlobeRenderer) => {
    renderer?.canvas.remove();
    renderer?.dispose();
    renderer = next;
    next.canvas.style.cssText = layer;
    wrap.append(next.canvas);
    // Lets the stylesheet switch on the effects that need a real GPU.
    document.documentElement.dataset.gfx = hardware ? "full" : "lite";
    if (width && height) applySize();
  };

  let sizedFor = "";
  const resize = () => {
    width = wrap.clientWidth;
    height = wrap.clientHeight;
    const key = `${width}x${height}@${window.devicePixelRatio}`;
    if (!width || !height || key === sizedFor) return;
    sizedFor = key;
    globeRadiusPx = height / 2 / (CAMERA_Z * HALF_FOV_TAN);

    if (still instanceof HTMLCanvasElement && !bakePlate(still, width, height, pixelRatio())) {
      // No WebGL at all: a CSS sphere stands in for the baked one.
      const fallback = document.createElement("div");
      fallback.className = "globe-fallback";
      still.replaceWith(fallback);
      still = fallback;
    }
    applySize();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(wrap);
  resize();

  /* ---------------------------------------------------------------- */
  /* Per-frame state                                                   */
  /* ---------------------------------------------------------------- */
  const frame: GlobeFrame = {
    time: 0,
    intro: reduced ? 1 : 0,
    lines: 0,
    fx: 0,
    spin: BASE_SPIN,
    tilt: BASE_TILT,
    parallaxX: 0,
    parallaxY: 0,
    offsetY: 0,
    scale: 1,
    rippleOrigin: [HUB_VECTORS[0], HUB_VECTORS[1]],
    ripple: [
      [1, 1, 0],
      [1, 1, 0],
    ],
    ping: HUB_VECTORS.map(() => 0),
    flights: Array.from(
      { length: FLIGHT_SLOTS },
      (): Flight => ({ route: -1, reverse: false, tail: 0, head: 0, glow: 0 }),
    ),
    orbits: ORBITS.map((orbit) => ({ roll: orbit.roll, heads: [...orbit.nodes] })),
    dustSpin: 0,
    dustTip: 0,
  };

  let spin = BASE_SPIN;
  let spinVelocity = reduced ? 0 : AUTO_SPIN;
  let tilt = BASE_TILT;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let lastMove = 0;
  let pointerX = 0;
  let pointerY = 0;
  let easedX = 0;
  let easedY = 0;
  const rippleProgress = [-1, -1]; // negative = idle

  /* ---------------------------------------------------------------- */
  /* Flights                                                           */
  /*                                                                   */
  /* A few flights are in the air at any time. Each draws on from one   */
  /* hub to another, rests, then draws off; where it lands the beacon   */
  /* flashes and a ripple runs out over the dots. A slot that comes     */
  /* free picks a route both of whose ends will be in view, so the      */
  /* flights follow the globe round instead of flying on its far side.  */
  /* ---------------------------------------------------------------- */
  const slots = frame.flights.map((_, index) => ({
    clock: 0,
    wait: 0.15 + index * 0.55, // staggered first take-offs
    grow: 1,
    hold: 1,
    shrink: 1,
  }));
  // When each route last flew. Never yet: the longest count as least recent,
  // so the first flights are the ones that cross between the areas.
  const lastFlown = ROUTES.map((route) => -1e9 - route.angle * 1e6);
  const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

  const startRipple = (hub: number) => {
    const free = rippleProgress.findIndex((progress) => progress < 0);
    if (free < 0) return;
    rippleProgress[free] = 0;
    frame.rippleOrigin[free] = HUB_VECTORS[hub];
  };

  /* Where a flight lands, the market's label (flag and name, rendered by
     GlobeCanvas below) shows above the city for a moment, following it as
     the globe turns, and fades if the city turns away. */
  const LABEL_SECONDS = 2.4;
  const labelNodes = labelsRoot ? [...labelsRoot.querySelectorAll<HTMLElement>("[data-hub]")] : [];
  const labelled = new Map<number, number>(); // hub → when its flight landed (frame.time)
  const placeLabels = () => {
    for (const [hub, landedAt] of labelled) {
      const node = labelNodes[hub];
      const age = frame.time - landedAt;
      if (!node || age > LABEL_SECONDS + 0.6) {
        node?.removeAttribute("data-on");
        labelled.delete(hub);
        continue;
      }
      const at = screenOf(HUB_VECTORS[hub], frame, width, height);
      node.toggleAttribute("data-on", age < LABEL_SECONDS && at.facing > 0.2);
      node.style.transform = `translate3d(${Math.round(at.x)}px,${Math.round(at.y)}px,0)`;
    }
  };

  /** Will this hub be well in view, and above the ribbons, at this spin? */
  const hubInView = (hub: number, spinThen: number) => {
    const at = viewOf(HUB_VECTORS[hub], spinThen, frame.tilt);
    return at.z > 0.15 && at.y > -0.62;
  };
  /**
   * A route whose two ends stay in view from take-off until the flight has
   * drawn off again, least recently flown first; -1 if there is none.
   */
  const pickRoute = () => {
    // where the globe will be shortly after take-off and when it is over
    const turning = clamp(spinVelocity, -0.3, 0.3);
    const soon = frame.spin + turning;
    const later = frame.spin + turning * 5.5;
    let best = -1;
    for (let r = 0; r < ROUTES.length; r++) {
      if (frame.flights.some((flight) => flight.route === r)) continue;
      const { from, to } = ROUTES[r];
      const seen = [from, to].every((hub) => hubInView(hub, soon) && hubInView(hub, later));
      if (!seen) continue;
      if (best < 0 || lastFlown[r] < lastFlown[best]) best = r;
    }
    return best;
  };

  const updateFlights = (dt: number, now: number) => {
    frame.flights.forEach((flight, index) => {
      const slot = slots[index];
      if (flight.route < 0) {
        slot.wait -= dt;
        if (slot.wait > 0) return;
        const route = pickRoute();
        if (route < 0) {
          slot.wait = 0.4;
          return;
        }
        lastFlown[route] = now;
        Object.assign(slot, flightTiming(ROUTES[route].angle), { clock: 0 });
        flight.route = route;
        flight.reverse = Math.random() < 0.5;
        flight.tail = flight.head = 0;
        frame.ping[flight.reverse ? ROUTES[route].to : ROUTES[route].from] = 0.55;
        if (reduced) slot.clock = slot.grow + slot.hold / 2; // a still: fully drawn
      }

      const route = ROUTES[flight.route];
      const before = slot.clock;
      if (!reduced) slot.clock += dt;
      const { clock, grow, hold, shrink } = slot;
      if (before < grow && clock >= grow) {
        const landing = flight.reverse ? route.from : route.to;
        frame.ping[landing] = 1;
        startRipple(landing);
        labelled.set(landing, frame.time);
      }
      flight.head = easeInOut(Math.min(clock / grow, 1));
      flight.tail = easeInOut(clamp((clock - grow - hold) / shrink, 0, 1));
      flight.glow = reduced ? 0.6 : 1 - smoothstep(grow, grow + hold * 0.7, clock);
      if (clock >= grow + hold + shrink) {
        flight.route = -1;
        slot.wait = 0.2 + Math.random() * 1.1;
      }
    });
  };

  /* ---------------------------------------------------------------- */
  /* Interaction                                                       */
  /* ---------------------------------------------------------------- */
  const overGlobe = (event: PointerEvent) => {
    const rect = wrap.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2 - frame.offsetY * globeRadiusPx;
    return Math.hypot(event.clientX - cx, event.clientY - cy) < globeRadiusPx * 1.06;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!overGlobe(event)) return;
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    lastMove = performance.now();
    spinVelocity = 0;
    wrap.setPointerCapture(event.pointerId);
    wrap.style.cursor = "grabbing";
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!dragging) {
      wrap.style.cursor = overGlobe(event) ? "grab" : "";
      return;
    }
    const now = performance.now();
    const dt = Math.max((now - lastMove) / 1000, 1 / 240);
    const dx = (event.clientX - lastX) / globeRadiusPx;
    const dy = (event.clientY - lastY) / globeRadiusPx;
    spin += dx;
    tilt = clamp(tilt + dy * 0.6, -0.2, 1.2);
    spinVelocity += (dx / dt - spinVelocity) * 0.35;
    lastX = event.clientX;
    lastY = event.clientY;
    lastMove = now;
  };
  const onPointerUp = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    if (performance.now() - lastMove > 120) spinVelocity = 0;
    spinVelocity = clamp(spinVelocity, -5, 5);
    if (wrap.hasPointerCapture(event.pointerId)) wrap.releasePointerCapture(event.pointerId);
    wrap.style.cursor = "";
  };
  const onWindowPointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    pointerY = (event.clientY / window.innerHeight) * 2 - 1;
  };

  wrap.addEventListener("pointerdown", onPointerDown);
  wrap.addEventListener("pointermove", onPointerMove);
  wrap.addEventListener("pointerup", onPointerUp);
  wrap.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("pointermove", onWindowPointer, { passive: true });

  /* ---------------------------------------------------------------- */
  /* Loop                                                              */
  /* ---------------------------------------------------------------- */
  let frameId = 0;
  let running = false;
  let inView = true;
  let previous = 0;
  let announced = false;
  let frameCost = 1 / 60;
  let lastTune = 0;
  let stillTransform = "";

  const tick = (now: number) => {
    frameId = requestAnimationFrame(tick);
    if (!renderer) return;
    const elapsed = (now - previous) / 1000;
    previous = now;
    const dt = Math.min(elapsed, 0.1);
    if (!reduced) frame.time += dt;
    const time = frame.time;

    // Keep it fluid, WebGL only: if frames keep running long once everything
    // has settled, first shed resolution, and if the "GPU" still cannot keep
    // up, hand over to the Canvas 2D renderer. That one is never scaled down:
    // it always draws at full sharpness.
    if (frame.intro < 1) lastTune = now + 1500; // ignore the busy first seconds
    frameCost += (Math.min(elapsed, 0.25) - frameCost) * 0.05;
    if (hardware && frameCost > 0.045 && now - lastTune > 2000) {
      lastTune = now;
      if (resolution > 0.62) {
        resolution = Math.max(0.6, resolution * 0.85);
        applySize();
      } else if (frameCost > 0.05) {
        hardware = false;
        resolution = 1;
        frameCost = 1 / 60;
        mount(createCanvasRenderer());
      }
    }

    // Intro: dots assemble, the globe spins into place, rings draw on.
    frame.intro = Math.min(1, frame.intro + Math.min(elapsed, 0.25) / INTRO_SECONDS);
    const settle = 1 - Math.pow(1 - frame.intro, 4);
    frame.lines = smoothstep(0.3, 0.95, frame.intro);
    frame.fx = smoothstep(0.5, 1, frame.intro);

    // Rotation: free-spinning with inertia, easing back to the idle speed.
    if (!dragging) {
      const idle = reduced ? 0 : AUTO_SPIN;
      spinVelocity += (idle - spinVelocity) * (1 - Math.exp(-dt * 1.5));
      spin += spinVelocity * dt;
      tilt += (BASE_TILT - tilt) * (1 - Math.exp(-dt * 1.1));
    }
    const follow = 1 - Math.exp(-dt * 2.6);
    easedX += (pointerX - easedX) * follow;
    easedY += (pointerY - easedY) * follow;

    // Scrolling turns the globe and lets it sink away slower than the page.
    const scrollY = window.scrollY;
    const scrolled = Math.min(scrollY / Math.max(window.innerHeight, 1), 1.3);
    frame.spin = spin - (1 - settle) * INTRO_SWING + scrollY * 0.0016;
    frame.tilt = tilt;
    frame.parallaxX = easedY * 0.1;
    frame.parallaxY = easedX * 0.16;
    frame.offsetY = -scrolled * 0.42;
    frame.scale = (0.9 + 0.1 * settle) * (1 - scrolled * 0.05);

    // The still follows the rig's drift and scale.
    const transform = `translate3d(0,${(-frame.offsetY * globeRadiusPx).toFixed(1)}px,0) scale(${frame.scale.toFixed(4)})`;
    if (transform !== stillTransform) {
      stillTransform = transform;
      still.style.transform = transform;
    }

    // Flights take off once the dots have nearly assembled; a ripple runs
    // out from wherever one lands.
    if (frame.intro > 0.6) updateFlights(dt, now);
    for (let i = 0; i < 2; i++) {
      let progress = rippleProgress[i];
      if (progress >= 0) progress += dt / RIPPLE_SECONDS;
      if (progress >= 1) progress = -1;
      rippleProgress[i] = progress;

      // Shape of the travelling band, in cosine space (no acos per dot).
      const shape = frame.ripple[i];
      if (progress < 0) shape[2] = 0;
      else {
        const radius = progress * RIPPLE_REACH;
        shape[0] = Math.cos(radius);
        shape[1] = 1 / ((0.05 + 0.07 * progress) * Math.max(Math.sin(radius), 0.12));
        shape[2] = Math.pow(1 - progress, 1.4);
      }
    }
    const decay = Math.exp(-dt * 1.4);
    for (let i = 0; i < frame.ping.length; i++) frame.ping[i] *= decay;

    ORBITS.forEach((orbit, i) => {
      const state = frame.orbits[i];
      state.roll = orbit.roll + Math.sin(time * 0.12 + orbit.radius * 3) * 0.045;
      orbit.nodes.forEach((start, j) => (state.heads[j] = fract(start + time * orbit.speed)));
    });
    frame.dustSpin = time * 0.018;
    frame.dustTip = Math.sin(time * 0.05) * 0.08;

    renderer.render(frame);
    if (labelled.size) placeLabels();
    if (!announced) {
      announced = true;
      onReady();
    }
  };

  let covered = false; // by a popup (see overlay.ts)
  const start = () => {
    if (running || !inView || covered || document.hidden || disposed) return;
    running = true;
    previous = performance.now();
    frameId = requestAnimationFrame(tick);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(frameId);
  };

  const viewObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) start();
    else stop();
  });
  viewObserver.observe(wrap);
  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVisibility);
  const onOverlay = (event: Event) => {
    covered = (event as CustomEvent<boolean>).detail;
    if (covered) stop();
    else start();
  };
  window.addEventListener(OVERLAY_EVENT, onOverlay);

  // Pick the renderer. three.js is only downloaded when a GPU will use it.
  if (hardware) {
    import("./renderWebGL")
      .then((module) => module.createWebGLRenderer())
      .catch(() => {
        hardware = false;
        return createCanvasRenderer();
      })
      .then((next) => {
        if (disposed) return next.dispose();
        mount(next);
        start();
      });
  } else {
    mount(createCanvasRenderer());
    start();
  }

  return () => {
    disposed = true;
    stop();
    viewObserver.disconnect();
    resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener(OVERLAY_EVENT, onOverlay);
    window.removeEventListener("pointermove", onWindowPointer);
    wrap.removeEventListener("pointerdown", onPointerDown);
    wrap.removeEventListener("pointermove", onPointerMove);
    wrap.removeEventListener("pointerup", onPointerUp);
    wrap.removeEventListener("pointercancel", onPointerUp);
    wrap.style.cursor = "";
    renderer?.canvas.remove();
    renderer?.dispose();
    still.remove();
  };
}

export default function GlobeCanvas({
  className = "",
  names = {},
}: {
  className?: string;
  /** market names in this language, by market code, for the landing labels */
  names?: Record<string, string>;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    return createGlobe(wrap, labelsRef.current, () => setReady(true));
  }, []);

  // The canvases are added to this element by createGlobe, after the labels;
  // the labels sit above them (z-index) and let the pointer through.
  return (
    <div
      ref={wrapRef}
      aria-hidden
      data-status={ready ? "ready" : "loading"}
      className={`globe-stage ${className}`}
    >
      <div ref={labelsRef} className="globe-labels">
        {HUBS.map((hub, index) => (
          <span key={index} data-hub={index} className="globe-label">
            <span className="globe-label-pill">
              <Flag code={hub.code} size={16} />
              {names[hub.code] ?? hub.code.toUpperCase()}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
