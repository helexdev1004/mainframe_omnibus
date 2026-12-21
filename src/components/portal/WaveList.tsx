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
import { bookedNotes } from "../waves-view";
import type { ViewProps } from "./copy";
import { totalText } from "./Overview";
import RequestWave from "./RequestWave";

/**
 * "Book a wave": every wave whose fieldwork has not ended, with the team's
 * bookings marked; the team's own waves stay until their results arrive.
 * It opens on the list (Ray's wish); the calendar is one click away. At the
 * top, a market that has no wave can be requested.
 */
export default function WaveList(props: ViewProps) {
  const { locale, t, names, route, toast } = props;
  const state = useLoad<PortalOverview>("GET /portal/overview");
  const [market, setMarket] = useState("");
  const [type, setType] = useState("");
  const [view, choose] = useWavesView("list", { forVisit: true });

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

  const data = state.data;
  const { waves, bookings } = data;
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

      <RequestWave
        t={t}
        locale={locale}
        names={names}
        toast={toast}
        route={route}
        terms={data.requestTerms}
        requests={data.waveRequests}
        userId={data.user.id}
        startOpen={route.get("request") === "1"}
        onSent={(waveRequests) => state.setData({ ...data, waveRequests })}
      />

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
              const open = wave.phase === "open";
              return (
                <WaveRow
                  key={wave.id}
                  wave={wave}
                  name={names[wave.market] ?? wave.market}
                  locale={locale}
                  t={t}
                  // a booked wave shows what the team has, not the price to book it
                  price={booking ? fill(t.portal.card.questions, { count: String(booking.questions) }) : undefined}
                  note={
                    booking
                      ? [
                          fill(t.portal.card.total, { price: totalText(booking.totalCents, wave, t, locale) }),
                          ...(open ? bookedNotes(booking, wave, t.portal.card, locale) : []),
                        ]
                      : undefined
                  }
                >
                  {booking ? (
                    <>
                      <span className="pf-chip" data-tone="sun">
                        {t.portal.card.booked}
                      </span>
                      <a {...link} className="btn btn-ink pf-btn-sm">
                        {open ? t.portal.card.addQuestions : t.portal.card.open}
                        <ArrowRight size={15} />
                      </a>
                    </>
                  ) : open ? (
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
