// How the platform runs. Set in next.config.ts.
//
// "demo"   – the static site (GitHub Pages): there is no server, so the
//            platform runs inside the visitor's browser, on a database kept
//            in that browser. Nothing is shared between visitors and no
//            emails are sent.
// "server" – the real thing: pages call /api, which talks to a database.

export const PLATFORM_MODE: "demo" | "server" =
  process.env.NEXT_PUBLIC_PLATFORM_MODE === "demo" ? "demo" : "server";

export const IS_DEMO = PLATFORM_MODE === "demo";

/** Where the site is mounted, e.g. "/mainframe_omnibus" on GitHub Pages. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
