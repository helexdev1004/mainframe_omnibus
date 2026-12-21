"use client";

import { fill } from "@/i18n/fill";
import { problemText } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import { daysBetween } from "@/platform/core/dates";
import type { BookingSummary, PortalOverview, Wave } from "@/platform/core/types";
import { money, monthYear, number } from "@/platform/format";
import Flag from "../Flag";
import { ArrowRight } from "../Icons";
import { initials, LoadProblem, Loading, PhaseChip } from "../platform/ui";
import { WaveRow } from "../platform/wave";
import { bookedNotes } from "../waves-view";
import type { ViewProps } from "./copy";
import { RequestCards } from "./RequestWave";

/** How long is left to send questions, while that is still possible. */
export function Deadline({ wave, today, t }: { wave: Wave; today: string; t: ViewProps["t"] }) {
  if (wave.phase !== "open") return null;
  const left = daysBetween(today, wave.questionsDue);
  return (
    <span className="pf-chip" data-tone="sun">
      <span className="pf-dot" />
      {left <= 0 ? t.portal.card.lastDay : fill(t.portal.card.daysLeft, { count: String(left) })}
    </span>
  );
}

/** A team total: the price, or "Free of charge" when a free wave costs nothing (yet). */
export const totalText = (cents: number, wave: Wave, t: ViewProps["t"], locale: string) =>
  cents === 0 && wave.basePriceCents === 0 ? t.price.free : money(cents, locale);

function BookingCard({
  booking,
  today,
  locale,
  t,
  names,
  route,
}: Omit<ViewProps, "toast"> & { booking: BookingSummary; today: string }) {
  const { wave } = booking;
  const card = t.portal.card;
  const notes = wave.phase === "open" ? bookedNotes(booking, wave, card, locale) : [];
  return (
    <article className="pf-card pf-booking flex flex-col gap-4">
      <div className="flex flex-wrap items-start gap-x-3.5 gap-y-2">
        <span className="wave-coin">
          <Flag code={wave.market} size={40} />
        </span>
        <div className="min-w-[8rem] flex-1">
          <h3 className="pf-wave-name">{names[wave.market] ?? wave.market}</h3>
          <p className="pf-wave-sub">{monthYear(wave.fieldworkStart, locale)}</p>
        </div>
        <span className="ml-auto">
          <PhaseChip phase={wave.phase} t={t.phases} />
        </span>
      </div>

      <dl className="pf-figures">
        <div>
          <dt>{t.portal.overview.facts.questions}</dt>
          <dd>{booking.questions}</dd>
        </div>
        <div>
          <dt>{card.totalLabel}</dt>
          <dd>{totalText(booking.totalCents, wave, t, locale)}</dd>
        </div>
      </dl>

      <p className="pf-small pf-muted font-semibold">
        {fill(card.yours, { count: String(booking.mine) })} · {fill(card.bookedBy, { name: booking.by.name })}
      </p>
      {/* while questions can be added: what more questions cost */}
      {notes.length > 0 && (
        <div className="pf-small grid gap-0.5 font-semibold">
          {notes.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
        <Deadline wave={wave} today={today} t={t} />
        <a {...route.link({ view: "wave", id: wave.id })} className="btn btn-ink pf-btn-sm ml-auto">
          {card.open}
          <ArrowRight size={15} />
        </a>
      </div>
    </article>
  );
}

/** The portal's first view: the team's bookings, waves open for booking, the team. */
export default function Overview(props: ViewProps) {
  const { locale, t, names, route, toast } = props;
  const state = useLoad<PortalOverview>("GET /portal/overview");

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

  const { user, team, bookings, waves, today, waveRequests } = state.data;
  const booked = new Set(bookings.map((booking) => booking.wave.id));
  const openAll = waves.filter((wave) => wave.phase === "open" && !booked.has(wave.id));
  const open = openAll.slice(0, 4);
  const copy = t.portal.overview;
  // the name in the greeting is set apart: "Hello, Anna"
  const [before, after = ""] = copy.hello.split("{name}");
  const figures: [string, number][] = [
    [copy.facts.booked, bookings.length],
    [copy.facts.questions, bookings.reduce((sum, booking) => sum + booking.questions, 0)],
    [copy.open, openAll.length],
  ];

  return (
    <>
      <div className="pf-head">
        <div>
          <h1 className="pf-title">
            {before}
            <span className="pf-accent">{user.firstName}</span>
            {after}
          </h1>
          <p className="pf-lede">{fill(copy.intro, { company: team.name })}</p>
          <dl className="pf-figures">
            {figures.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{number(value, locale)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <a {...route.link({ view: "waves" })} className="btn btn-sun pf-btn">
          {t.portal.nav.waves}
          <ArrowRight size={17} />
        </a>
      </div>

      <div className="pf-split">
        <div className="pf-primary">
          <section aria-labelledby="pf-bookings">
            <div className="pf-section-head">
              <h2 id="pf-bookings" className="pf-h2">
                {copy.bookings}
              </h2>
            </div>
            {bookings.length ? (
              <div className="pf-grid pf-grid-2">
                {bookings.map((booking) => (
                  <BookingCard
                    key={booking.bookingId}
                    booking={booking}
                    today={today}
                    locale={locale}
                    t={t}
                    names={names}
                    route={route}
                  />
                ))}
              </div>
            ) : (
              <div className="pf-empty">
                <strong>{copy.noBookings}</strong>
                {copy.noBookingsHint}
              </div>
            )}
          </section>

          {/* waves the team asked for: waiting for approval, or answered lately */}
          {waveRequests.length > 0 && (
            <section className="pf-section" aria-labelledby="pf-requests">
              <div className="pf-section-head">
                <h2 id="pf-requests" className="pf-h2">
                  {copy.requests}
                </h2>
                <a {...route.link({ view: "waves", request: "1" })} className="pf-link">
                  {t.portal.request.button}
                  <ArrowRight size={15} />
                </a>
              </div>
              <p className="pf-small pf-muted -mt-1 mb-4">{copy.requestsHint}</p>
              <RequestCards
                requests={waveRequests}
                names={names}
                locale={locale}
                t={t}
                route={route}
                toast={toast}
                userId={user.id}
                onChange={(next) => state.setData({ ...state.data!, waveRequests: next })}
              />
            </section>
          )}

          <section className="pf-section" aria-labelledby="pf-open">
            <div className="pf-section-head">
              <h2 id="pf-open" className="pf-h2">
                {copy.open}
              </h2>
              <a {...route.link({ view: "waves" })} className="pf-link">
                {copy.all}
                <ArrowRight size={15} />
              </a>
            </div>
            {open.length ? (
              <div className="pf-stack pf-waves">
                {open.map((wave) => (
                  <WaveRow
                    key={wave.id}
                    wave={wave}
                    name={names[wave.market] ?? wave.market}
                    locale={locale}
                    t={t}
                  >
                    <a {...route.link({ view: "wave", id: wave.id })} className="btn btn-sun pf-btn-sm">
                      {t.portal.card.book}
                      <ArrowRight size={15} />
                    </a>
                  </WaveRow>
                ))}
              </div>
            ) : (
              <p className="pf-empty">{copy.noOpen}</p>
            )}
          </section>
        </div>

        <aside className="pf-side">
          <section className="pf-card" aria-labelledby="pf-team">
            <h2 id="pf-team" className="pf-label">
              {copy.team}
            </h2>
            <p className="mt-2 text-[18px] font-bold tracking-[-0.01em]">{team.name}</p>
            {team.vat && <p className="pf-small pf-muted">{team.vat}</p>}
            <ul className="pf-people mt-5">
              {team.members.map((member) => (
                <li key={member.id} className="pf-person">
                  <span className="pf-initials">{initials(member.name)}</span>
                  <span className="min-w-0">
                    <span className="pf-person-name block">
                      {member.name}
                      {member.you && <span className="pf-muted font-semibold"> · {copy.you}</span>}
                    </span>
                    <span className="pf-person-mail block">{member.email}</span>
                  </span>
                  {member.status === "invited" ? (
                    <span className="pf-chip" data-tone="soft">
                      {copy.invited}
                    </span>
                  ) : (
                    <span />
                  )}
                </li>
              ))}
            </ul>
            <p className="pf-small pf-muted mt-5">{copy.teamHint}</p>
          </section>
        </aside>
      </div>
    </>
  );
}
