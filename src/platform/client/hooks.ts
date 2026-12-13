"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { api, type ApiProblem } from "./api";

type Loaded<T> = {
  /** what the data was loaded for; data for anything else is not shown */
  key: string | null;
  data: T | null;
  error: ApiProblem | null;
  loading: boolean;
};

/**
 * Loads something from the platform, and again whenever `route` or `input`
 * change. `reload` fetches it afresh; `setData` puts in what a change
 * returned, to save a round trip.
 */
export function useLoad<T>(route: `GET /${string}` | null, input?: Record<string, string>) {
  const key = route ? `${route} ${JSON.stringify(input ?? {})}` : null;
  const [state, setState] = useState<Loaded<T>>({ key: null, data: null, error: null, loading: true });
  const latest = useRef(0);
  const request = useRef({ route, input });
  request.current = { route, input };

  const load = useCallback(async () => {
    const { route, input } = request.current;
    if (!route || !key) return;
    const mine = ++latest.current;
    setState((previous) =>
      previous.key === key
        ? { ...previous, loading: true, error: null }
        : { key, data: null, error: null, loading: true },
    );
    try {
      const data = await api<T>(route, input);
      if (mine === latest.current) setState({ key, data, error: null, loading: false });
    } catch (error) {
      if (mine === latest.current) {
        setState((previous) => ({ ...previous, error: error as ApiProblem, loading: false }));
      }
    }
  }, [key]);

  useEffect(() => {
    void load();
  }, [load]);

  const setData = useCallback((data: T) => setState({ key, data, error: null, loading: false }), [key]);
  const current = state.key === key;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: !current || state.loading,
    reload: load,
    setData,
  };
}

export type Route = {
  /** false until the address has been read (the pages are static) */
  ready: boolean;
  get: (name: string) => string;
  /** shows another view, as a new entry in the browser's history */
  go: (next: Record<string, string | undefined>) => void;
  /** the address of a view, for a real link */
  href: (next: Record<string, string | undefined>) => string;
  /** props for an <a> that shows a view: a real link, followed without a page load */
  link: (next: Record<string, string | undefined>) => {
    href: string;
    onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
  };
};

const toQuery = (next: Record<string, string | undefined>) => {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(next)) if (value) query.set(name, value);
  const text = query.toString();
  return text ? `?${text}` : "";
};

/**
 * Which view of a single-page section (the portal, the admin) is showing,
 * kept in the address's query string: ?view=wave&id=… Views can then be
 * linked to, reloaded, and walked through with the back button, on a static
 * site that has one HTML file per page.
 */
export function useRoute(): Route {
  const [search, setSearch] = useState<string | null>(null);

  useEffect(() => {
    const read = () => setSearch(window.location.search);
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const params = useMemo(() => new URLSearchParams(search ?? ""), [search]);

  return useMemo<Route>(() => {
    const go = (next: Record<string, string | undefined>) => {
      const query = toQuery(next);
      window.history.pushState(null, "", `${window.location.pathname}${query}`);
      setSearch(query);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    // "?" alone is this page without a query: the first view
    const href = (next: Record<string, string | undefined>) => toQuery(next) || "?";
    return {
      ready: search !== null,
      get: (name) => params.get(name) ?? "",
      go,
      href,
      link: (next) => ({
        href: href(next),
        onClick: (event) => {
          // a new tab or window is the browser's business
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
          }
          event.preventDefault();
          go(next);
        },
      }),
    };
  }, [search, params]);
}
