"use client";

import { useState } from "react";
import { fill } from "@/i18n/fill";
import { problemText } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import type { PortalOverview } from "@/platform/core/types";
import { ArrowRight } from "../Icons";
import { LoadProblem, Loading } from "../platform/ui";
import { byMonth, filterWaves, MonthHeading, WaveFilters, WaveRow } from "../platform/wave";
import WaveCalendar, { useWavesView, ViewSwitch } from "../platform/WaveCalendar";
import type { ViewProps } from "./copy";
import { totalText } from "./Overview";

/**
 * "Book a wave": every wave whose fieldwork has not ended, with the team's
 * bookings marked; the team's own waves stay until their results arrive.
 */
export default function WaveList(props: ViewProps) {
  const { locale, t, names, route } = props;
  const state = useLoad<PortalOverview>("GET /portal/overview");
  const [market, setMarket] = useState("");
  const [type, setType] = useState("");
  const [view, choose] = useWavesView();

  if (!state.data) {
    return state.error ? (
      <LoadProblem
        message={problemText(t.errors, state.error)}
        retry={t.common.retry}
        onRetry={state.reload}
      />
    ) : (
      <Loading label={t.common.loading} />
    );
  }

  const { waves, bookings } = state.data;
  const bookedBy = new Map(bookings.map((booking) => [booking.wave.id, booking]));
  const shown = filterWaves(waves, market, type);

  return (
    <>
      <div className="pf-head">
        <div>
          <h1 className="pf-title">{t.portal.waves.title}</h1>
          <p className="pf-lede">{t.portal.waves.intro}</p>
        </div>
      </div>

      <WaveFilters
        waves={waves}
        names={names}
        locale={locale}
        t={t}
        market={market}
        type={type}
        onMarket={setMarket}
        onType={setType}
        shown={shown.length}
        extra={<ViewSwitch value={view} onChange={choose} t={t.calendar} />}
      />

      {!shown.length && <p className="pf-empty">{t.schedule.empty}</p>}

      {view === "calendar" && shown.length > 0 && (
        <WaveCalendar
          waves={shown}
          names={names}
          locale={locale}
          t={t.calendar}
          mode="status"
          isBooked={(wave) => bookedBy.has(wave.id)}
          onOpen={(wave) => route.go({ view: "wave", id: wave.id })}
        />
      )}

      {view === "list" && byMonth(shown).map(([month, list]) => (
        <section key={month}>
          <MonthHeading month={month} locale={locale} />
          <div className="pf-stack pf-waves">
            {list.map((wave) => {
              const booking = bookedBy.get(wave.id);
              const link = route.link({ view: "wave", id: wave.id });
              return (
                <WaveRow
                  key={wave.id}
                  wave={wave}
                  name={names[wave.market] ?? wave.market}
                  locale={locale}
                  t={t}
                  note={
                    booking
                      ? fill(t.portal.card.total, {
                          price: totalText(booking.totalCents, wave, t, locale),
                        })
                      : undefined
                  }
                >
                  {booking ? (
                    <>
                      <span className="pf-chip" data-tone="sun">
                        {t.portal.card.booked}
                      </span>
                      <a {...link} className="btn btn-ink pf-btn-sm">
                        {t.portal.card.open}
                        <ArrowRight size={15} />
                      </a>
                    </>
                  ) : wave.phase === "open" ? (
                    <a {...link} className="btn btn-sun pf-btn-sm">
                      {t.portal.card.book}
                      <ArrowRight size={15} />
                    </a>
                  ) : (
                    <a {...link} className="pf-text-btn">
                      {t.portal.card.open}
                    </a>
                  )}
                </WaveRow>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
