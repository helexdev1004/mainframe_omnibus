"use client";

import { useState } from "react";
import { useLoad } from "@/platform/client/hooks";
import { MARKETS } from "@/platform/core/markets";
import type { AdminWaves } from "@/platform/core/types";
import { Plus } from "../platform/icons";
import { Dialog, LoadProblem, Loading } from "../platform/ui";
import { byMonth, MonthHeading } from "../platform/wave";
import WaveCalendar, { useWavesView, ViewSwitch } from "../platform/WaveCalendar";
import { day, errorMessage, euros, Head, Market, PHASES, StatusChip, TYPES, type AdminView } from "./common";
import WaveDetail from "./WaveDetail";
import WaveForm from "./WaveForm";

const CALENDAR = {
  view: "View",
  list: "List",
  calendar: "Calendar",
  previous: "Previous month",
  next: "Next month",
  legend: { due: "Questions due", start: "Fieldwork starts", end: "Fieldwork ends", delivery: "Results" },
  // the team's calendar shows the four dates; these are for clients' calendars
  status: { booked: "Booked", open: "Open for booking", results: "Results ready", past: "Closed, not booked" },
  free: "free",
  closed: "Booking closed",
  noDates: "No wave dates this month.",
  addToCalendar: "Add to calendar",
};

/** Every wave, month by month; or one wave, when the address names it. */
export default function Waves(props: AdminView) {
  const id = props.route.get("id");
  return id ? <WaveDetail key={id} id={id} {...props} /> : <WaveTable {...props} />;
}

function WaveTable({ route, toast }: AdminView) {
  const state = useLoad<AdminWaves>("GET /admin/waves");
  const [creating, setCreating] = useState(false);
  const [past, setPast] = useState(false);
  const [status, setStatus] = useState("");
  const [market, setMarket] = useState("");
  const [view, choose] = useWavesView();

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  const { waves, defaults, today } = state.data;
  const shown = waves.filter(
    (wave) =>
      (past || wave.phase !== "delivered") &&
      (!status || wave.status === status) &&
      (!market || wave.market === market),
  );

  return (
    <>
      <Head
        title="Waves"
        lede="The omnibus schedule. Each wave runs in one market with four dates; clients see published waves and can book them until their questions are due."
      >
        <button type="button" className="btn btn-sun pf-btn" onClick={() => setCreating(true)}>
          <Plus size={17} />
          New wave
        </button>
      </Head>

      <div className="pf-filters pf-compact">
        <label className="pf-filter">
          <span>Market</span>
          <select className="field-select" value={market} onChange={(event) => setMarket(event.target.value)}>
            <option value="">All markets</option>
            {MARKETS.map((entry) => (
              <option key={entry.code} value={entry.code}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>
        <label className="pf-filter">
          <span>Status</span>
          <select className="field-select" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <label className="pf-check self-center">
          <input type="checkbox" checked={past} onChange={(event) => setPast(event.target.checked)} />
          Show delivered waves
        </label>
        <p className="pf-filters-end">Waves shown: {shown.length}</p>
        <ViewSwitch value={view} onChange={choose} t={CALENDAR} />
      </div>

      {!shown.length && <p className="pf-empty">No waves match. Create one with “New wave”.</p>}

      {view === "calendar" && shown.length > 0 && (
        <WaveCalendar
          waves={shown}
          names={Object.fromEntries(MARKETS.map((entry) => [entry.code, entry.name]))}
          locale="en"
          t={CALENDAR}
          onOpen={(wave) => route.go({ tab: "waves", id: wave.id })}
        />
      )}

      {view === "list" && byMonth(shown).map(([month, list]) => (
        <section key={month} className="mb-2">
          <MonthHeading month={month} locale="en-GB" />
          <div className="pf-card">
            <div className="pf-table-wrap">
              <table className="pf-table">
                <thead>
                  <tr>
                    <th>Market</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Questions due</th>
                    <th>Fieldwork</th>
                    <th>Delivery</th>
                    <th className="pf-num">Bookings</th>
                    <th className="pf-num">Questions</th>
                    <th className="pf-num">Booked</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((wave) => (
                    <tr
                      key={wave.id}
                      data-click
                      onClick={(event) => {
                        // the market's own link handles clicks on it
                        if ((event.target as Element).closest("a")) return;
                        route.go({ tab: "waves", id: wave.id });
                      }}
                    >
                      <td>
                        <a {...route.link({ tab: "waves", id: wave.id })}>
                          <Market code={wave.market} />
                        </a>
                        <span className="pf-small pf-muted block">{PHASES[wave.phase]}</span>
                      </td>
                      <td>{TYPES[wave.type]}</td>
                      <td>
                        <StatusChip status={wave.status} />
                      </td>
                      <td className="pf-nowrap">
                        <strong>{day(wave.questionsDue)}</strong>
                      </td>
                      <td className="pf-nowrap">
                        {day(wave.fieldworkStart)} – {day(wave.fieldworkEnd)}
                      </td>
                      <td className="pf-nowrap">{day(wave.deliveryDate)}</td>
                      <td className="pf-num">{wave.bookings}</td>
                      <td className="pf-num">{wave.questions}</td>
                      <td className="pf-num">{euros(wave.totalCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ))}

      <Dialog open={creating} onClose={() => setCreating(false)} title="New wave" closeLabel="Close" wide>
        {creating && (
          <WaveForm
            defaults={defaults}
            today={today}
            onClose={() => setCreating(false)}
            onSaved={(message) => {
              setCreating(false);
              toast(message);
              void state.reload();
            }}
          />
        )}
      </Dialog>
    </>
  );
}
