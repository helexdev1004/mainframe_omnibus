"use client";

import { useEffect, useState } from "react";
import type { PublicWaves } from "../core/types";
import { hasDemoData, untouchedSchedule } from "../demo/public";
import { IS_DEMO } from "../mode";
import { api } from "./api";

// The public schedule, fetched once per page however many parts of the page
// show it (the hero's "next wave" and the waves section, on the homepage).

let request: Promise<PublicWaves> | null = null;

function load() {
  request ??= (
    IS_DEMO && !hasDemoData()
      ? Promise.resolve(untouchedSchedule())
      : api<PublicWaves>("GET /public/waves")
  ).catch((error) => {
    request = null;
    throw error;
  });
  return request;
}

/**
 * The published waves, or null until they have loaded (and if they cannot
 * be). `whenIdle` waits for the page to settle first: on the demo site,
 * loading means starting a database in the browser, which should not
 * compete with the page's first paint.
 */
export function usePublicWaves({ whenIdle = false } = {}) {
  const [data, setData] = useState<PublicWaves | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    const start = () => {
      load().then(
        (result) => current && setData(result),
        () => current && setFailed(true),
      );
    };
    // only starting the demo's database is worth waiting for
    if (!whenIdle || !IS_DEMO || !hasDemoData()) {
      start();
      return () => {
        current = false;
      };
    }
    const timer = window.setTimeout(start, 900);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [whenIdle]);

  return { data, failed };
}
