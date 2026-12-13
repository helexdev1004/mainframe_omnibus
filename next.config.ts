import type { NextConfig } from "next";

// The site is built in one of two ways.
//
// · For GitHub Pages (the deploy workflow sets GITHUB_PAGES and
//   PAGES_BASE_PATH): plain static files served from /<repository>/. There
//   is no server, so the platform runs as a demo inside the browser.
// · For a server (`npm run build` + `npm start`, or a host such as Vercel):
//   the pages call the API in src/app/api, which talks to a database.
const forPages = process.env.GITHUB_PAGES === "true";
const basePath = process.env.PAGES_BASE_PATH ?? "";
const mode = forPages || process.env.PLATFORM_MODE === "demo" ? "demo" : "server";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // every page's address ends with a slash, in both kinds of build, so the
  // links between pages (plain <a> elements) are the same in both
  trailingSlash: true,
  env: {
    // read by the pages' links, which are plain <a> elements
    NEXT_PUBLIC_BASE_PATH: forPages ? basePath : "",
    // read by src/platform/mode.ts
    NEXT_PUBLIC_PLATFORM_MODE: mode,
  },
  // Files ending in ".server.ts" (the API route) only count as routes in a
  // server build: a static export cannot contain them.
  pageExtensions: mode === "server" ? ["server.ts", "tsx", "ts"] : ["tsx", "ts"],
  experimental: {
    // The dev server's on-disk cache once kept serving a stylesheet that was
    // missing a component's classes, across restarts: on a synced folder
    // (OneDrive here) it can miss file changes. Without it `next dev` just
    // compiles fresh on each start.
    turbopackFileSystemCacheForDev: false,
  },
  ...(forPages && {
    output: "export",
    basePath,
    // there is no image optimisation server on a static host
    images: { unoptimized: true },
  }),
};

export default nextConfig;
