"use client";

import { useState } from "react";
import { useLoad } from "@/platform/client/hooks";
import type { AdminBookings } from "@/platform/core/types";
import { Download } from "../platform/icons";
import { LoadProblem, Loading } from "../platform/ui";
import {
  day,
  downloadCsv,
  errorMessage,
  euros,
  Head,
  Market,
  marketName,
  moment,
  PHASES,
  type AdminView,
} from "./common";
import { QUESTION_HEADER, questionRow } from "./export";

/** Every booking, newest first, with the spreadsheets for fieldwork and invoicing. */
export default function Bookings({ route }: AdminView) {
  const state = useLoad<AdminBookings>("GET /admin/bookings");
  const [cancelled, setCancelled] = useState(false);

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  const { bookings, rows, today } = state.data;
  const shown = bookings.filter((booking) => cancelled || booking.status === "active");
  const active = bookings.filter((booking) => booking.status === "active");

  const exportBookings = () =>
    downloadCsv(
      `omnibus-bookings-${today}.csv`,
      [
        "Booked on",
        "Market",
        "Wave type",
        "Questions due",
        "Fieldwork start",
        "Client group",
        "Booked by",
        "Client reference",
        "Questions",
        "Total (EUR, excl. VAT)",
        "Status",
      ],
      bookings.map((booking) => [
        booking.createdAt.slice(0, 10),
        marketName(booking.wave.market),
        booking.wave.type === "free" ? "Free" : "Standard",
        booking.wave.questionsDue,
        booking.wave.fieldworkStart,
        booking.group.name,
        booking.by.name,
        booking.reference,
        booking.questions,
        (booking.totalCents / 100).toFixed(2),
        booking.status === "active" ? "Active" : "Cancelled",
      ]),
    );

  return (
    <>
      <Head
        title="Bookings"
        lede="Every booking by every client group. The spreadsheets hold the questions for fieldwork, and the totals for invoicing."
      >
        <button
          type="button"
          className="btn btn-sun pf-btn"
          disabled={!rows.length}
          onClick={() => downloadCsv(`omnibus-questions-${today}.csv`, QUESTION_HEADER, rows.map(questionRow))}
        >
          <Download size={17} />
          Questions (CSV)
        </button>
        <button type="button" className="btn pf-btn-plain pf-btn" disabled={!bookings.length} onClick={exportBookings}>
          <Download size={17} />
          Bookings (CSV)
        </button>
      </Head>

      <div className="pf-filters">
        <label className="pf-check">
          <input type="checkbox" checked={cancelled} onChange={(event) => setCancelled(event.target.checked)} />
          Show cancelled bookings
        </label>
        <p className="pf-filters-end">
          Active bookings: {active.length} · Booked: {euros(active.reduce((sum, booking) => sum + booking.totalCents, 0))}
        </p>
      </div>

      {shown.length ? (
        <div className="pf-card">
          <div className="pf-table-wrap">
            <table className="pf-table">
              <thead>
                <tr>
                  <th>Wave</th>
                  <th>Client group</th>
                  <th>Booked</th>
                  <th>Reference</th>
                  <th className="pf-num">Questions</th>
                  <th className="pf-num">Total</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((booking) => (
                  <tr
                    key={booking.id}
                    data-click
                    onClick={(event) => {
                      if ((event.target as Element).closest("a")) return;
                      route.go({ tab: "waves", id: booking.wave.id });
                    }}
                  >
                    <td>
                      <a {...route.link({ tab: "waves", id: booking.wave.id })}>
                        <Market code={booking.wave.market} />
                      </a>
                      <span className="pf-small pf-muted block">
                        {day(booking.wave.fieldworkStart)} · {PHASES[booking.wave.phase]}
                      </span>
                    </td>
                    <td>
                      <strong>{booking.group.name}</strong>
                      <span className="pf-small pf-muted block">{booking.by.name}</span>
                    </td>
                    <td className="pf-nowrap">{moment(booking.createdAt)}</td>
                    <td>{booking.reference}</td>
                    <td className="pf-num">{booking.questions}</td>
                    <td className="pf-num">
                      {booking.status === "active" ? (
                        <strong>{euros(booking.totalCents)}</strong>
                      ) : (
                        <span className="pf-chip" data-tone="bad">
                          Cancelled
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className="pf-empty">No bookings yet.</p>
      )}
    </>
  );
}
