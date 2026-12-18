"use client";

import { useEffect, useState } from "react";
import type { BookingSummary, PortalOverview } from "../core/types";
import { api, readAccount, SESSION_ENDED, type AccountNote } from "./api";

// The public pages are static: who is visiting is only known in the browser,
// once the page has loaded. These hooks give the page the logged-in note
// (see api.ts) and, for a client, the waves their team has booked, so the
// homepage can show "Booked by your team" instead of a price to book.

/** The logged-in note, or null (also before the page has loaded). */
export function useAccountNote() {
  const [note, setNote] = useState<AccountNote | null>(null);
  useEffect(() => {
    setNote(readAccount());
    const ended = () => setNote(null);
    window.addEventListener(SESSION_ENDED, ended);
    return () => window.removeEventListener(SESSION_ENDED, ended);
  }, []);
  return note;
}

/** For a logged-in client: the team's bookings by wave id; otherwise an empty map. */
export function useTeamBookings(note: AccountNote | null) {
  const [bookings, setBookings] = useState<Map<string, BookingSummary>>(() => new Map());
  const client = note?.role === "client";
  useEffect(() => {
    if (!client) {
      setBookings(new Map());
      return;
    }
    let current = true;
    api<PortalOverview>("GET /portal/overview").then(
      (overview) => current && setBookings(new Map(overview.bookings.map((booking) => [booking.wave.id, booking]))),
      // the session may have ended: the page simply shows the waves as to everyone
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [client]);
  return bookings;
}
