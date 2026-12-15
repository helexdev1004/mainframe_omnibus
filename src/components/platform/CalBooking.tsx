"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "../Icons";

/* ------------------------------------------------------------------ */
/* An outside booking page inside the "Book a meeting" page.           */
/*                                                                     */
/* A Cal.com link (cal.com/<name>/<event>) is shown in the page, with  */
/* Cal.com's own embed: the visitor picks a time and books there, and  */
/* Cal.com sends the confirmation and the Teams link. Any other link   */
/* is offered as a button. Either way the link can also be opened in   */
/* a new tab, in case the calendar cannot be shown here (a blocker).   */
/* ------------------------------------------------------------------ */

type CalApi = ((...args: unknown[]) => void) & { loaded?: boolean; q?: unknown[]; ns?: Record<string, unknown> };

const EMBED_SCRIPT = "https://app.cal.com/embed/embed.js";

/** Cal.com's embed loader, as Cal.com publishes it: queues calls until embed.js has loaded. */
function calApi(): CalApi {
  const w = window as unknown as { Cal?: CalApi };
  if (!w.Cal) {
    const queue = (api: CalApi, args: unknown) => api.q!.push(args);
    const cal = function (...args: unknown[]) {
      const self = w.Cal!;
      if (!self.loaded) {
        self.ns = {};
        self.q = self.q ?? [];
        const script = document.createElement("script");
        script.src = EMBED_SCRIPT;
        script.async = true;
        document.head.appendChild(script);
        self.loaded = true;
      }
      queue(self, args);
    } as CalApi;
    cal.q = [];
    w.Cal = cal;
  }
  return w.Cal;
}

/** "https://cal.com/raycho-garnenkov/30min" → { origin, calLink }, or null for another kind of link. */
export function calLinkOf(link: string) {
  try {
    const url = new URL(link);
    if (!/(^|\.)cal\.com$/.test(url.hostname)) return null;
    const calLink = url.pathname.replace(/^\/+|\/+$/g, "");
    return calLink ? { origin: url.origin, calLink } : null;
  } catch {
    return null;
  }
}

export default function CalBooking({
  link,
  openLabel,
  loadingLabel,
}: {
  link: string;
  /** "Open the calendar in a new tab" */
  openLabel: string;
  loadingLabel: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const cal = calLinkOf(link);

  useEffect(() => {
    const element = box.current;
    if (!cal || !element) return;
    // in development React runs effects twice: one calendar only
    element.replaceChildren();
    const api = calApi();
    api("init", { origin: cal.origin });
    api("inline", {
      elementOrSelector: element,
      calLink: cal.calLink,
      layout: "month_view",
      config: { layout: "month_view", theme: "light" },
    });
    api("ui", { theme: "light", hideEventTypeDetails: false, layout: "month_view", styles: { branding: { brandColor: "#141414" } } });
    // the loading note goes once the calendar has drawn itself
    const watch = new MutationObserver(() => {
      if (element.querySelector("iframe")) setShown(true);
    });
    watch.observe(element, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [cal?.origin, cal?.calLink]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="auth-panel cal-panel">
      {cal ? (
        <>
          {!shown && <p className="cal-loading">{loadingLabel}</p>}
          <div ref={box} className="cal-inline" />
        </>
      ) : null}
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className={cal ? "cal-open" : "btn btn-sun h-12 self-start px-6 text-[15px]"}
      >
        {openLabel}
        <ArrowRight size={cal ? 15 : 17} />
      </a>
    </div>
  );
}
