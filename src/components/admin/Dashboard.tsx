"use client";

import { useState } from "react";
import { api } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import type { AdminDashboard, AdminNotification } from "@/platform/core/types";
import { meetingTime, monthYear } from "@/platform/format";
import { LoadProblem, Loading } from "../platform/ui";
import { day, errorMessage, euros, Head, Market, marketName, moment, type AdminView } from "./common";

type Target = Record<string, string>;

/** What a notification says, and where it leads. */
function describe(item: AdminNotification): { text: string; target: Target } {
  const detail = item.detail;
  const wave = detail.market ? `${marketName(detail.market)}, ${monthYear(detail.start, "en")}` : "";
  const toWave = { tab: "waves", id: detail.waveId ?? "" };
  switch (item.kind) {
    case "request.new":
      return { text: `New access request from ${detail.name} (${detail.company})`, target: { tab: "requests" } };
    case "meeting.new":
      return {
        text: detail.startsAt
          ? `${detail.name} (${detail.company}) booked a meeting: ${meetingTime(detail.startsAt, "en")}`
          : `${detail.name} (${detail.company}) would like a meeting and wrote when suits them`,
        target: { tab: "meetings" },
      };
    case "booking.new":
      return { text: `${detail.group} booked ${wave}. Booked by ${detail.by}; questions: ${detail.questions}`, target: toWave };
    case "questions.added":
      return { text: `${detail.by} (${detail.group}) added a question to ${wave}. Questions now: ${detail.questions}`, target: toWave };
    case "booking.cancelled":
      return { text: `${detail.by} (${detail.group}) cancelled the booking of ${wave}`, target: toWave };
    case "user.activated":
      return { text: `${detail.name} activated their account`, target: { tab: "clients" } };
  }
}

function Stat({
  label,
  value,
  alert,
  onOpen,
}: {
  label: string;
  value: string | number;
  alert?: boolean;
  onOpen: () => void;
}) {
  return (
    <button type="button" className="pf-stat" data-alert={alert || undefined} onClick={onOpen}>
      <span className="pf-label">{label}</span>
      <span className="pf-stat-value">{value}</span>
    </button>
  );
}

export default function Dashboard({ route, refreshCounts }: AdminView) {
  const state = useLoad<AdminDashboard>("GET /admin/dashboard");
  const [failure, setFailure] = useState<string | null>(null);

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  const { stats, notifications, unread, deadlines } = state.data;
  const go = (target: Target) => route.go(target);

  const open = async (item: AdminNotification) => {
    if (!item.read) {
      try {
        await api("POST /admin/notifications/read", { id: item.id });
        refreshCounts();
      } catch {
        // it stays unread; the link still works
      }
    }
    go(describe(item).target);
  };

  const readAll = async () => {
    setFailure(null);
    try {
      await api("POST /admin/notifications/read", { all: true });
      await state.reload();
      refreshCounts();
    } catch (error) {
      setFailure(errorMessage(error));
    }
  };

  return (
    <>
      <Head
        title="Dashboard"
        lede="Requests waiting for you, meetings booked, what clients booked, and the deadlines coming up."
      />

      <div className="pf-stats">
        <Stat
          label="Access requests waiting"
          value={stats.pendingRequests}
          alert={stats.pendingRequests > 0}
          onOpen={() => go({ tab: "requests" })}
        />
        <Stat label="Waves open for booking" value={stats.openWaves} onOpen={() => go({ tab: "waves" })} />
        <Stat label="Bookings in upcoming waves" value={stats.bookings} onOpen={() => go({ tab: "bookings" })} />
        <Stat label="Booked, excl. VAT" value={euros(stats.bookedCents)} onOpen={() => go({ tab: "bookings" })} />
        <Stat label="Client accounts" value={stats.clients} onOpen={() => go({ tab: "clients" })} />
        <Stat
          label={stats.pendingMeetings > 0 ? "Meetings · requests waiting" : "Upcoming meetings"}
          value={stats.pendingMeetings > 0 ? stats.pendingMeetings : stats.upcomingMeetings}
          alert={stats.pendingMeetings > 0}
          onOpen={() => go({ tab: "meetings" })}
        />
        <Stat label="Upcoming waves" value={stats.upcomingWaves} onOpen={() => go({ tab: "waves" })} />
        <Stat label="Questions in upcoming waves" value={stats.questions} onOpen={() => go({ tab: "bookings" })} />
      </div>

      <div className="pf-split pf-section">
        <section className="pf-card pf-primary" aria-labelledby="ad-feed">
          <div className="pf-section-head">
            <h2 id="ad-feed" className="pf-h2">
              Notifications {unread > 0 && <span className="pf-chip ml-1" data-tone="sun">New: {unread}</span>}
            </h2>
            {unread > 0 && (
              <button type="button" className="pf-text-btn" onClick={readAll}>
                Mark all as read
              </button>
            )}
          </div>
          {failure && <p className="field-error">{failure}</p>}
          {notifications.length ? (
            <ul className="pf-feed">
              {notifications.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="pf-feed-item w-full"
                    data-unread={!item.read || undefined}
                    onClick={() => open(item)}
                  >
                    <span className="pf-feed-text">{describe(item).text}</span>
                    <time dateTime={item.at}>{moment(item.at)}</time>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pf-empty">Nothing yet. New requests and bookings appear here.</p>
          )}
        </section>

        <section className="pf-card pf-side" aria-labelledby="ad-deadlines">
          <h2 id="ad-deadlines" className="pf-h2">
            Questions due soon
          </h2>
          <p className="pf-small pf-muted mt-1">Waves whose questions are due in the next 3 weeks.</p>
          {deadlines.length ? (
            <ul className="mt-4 grid gap-2">
              {deadlines.map((wave) => (
                <li key={wave.id}>
                  <a
                    {...route.link({ tab: "waves", id: wave.id })}
                    className="flex items-center justify-between gap-3 rounded-[14px] border border-black/10 px-3.5 py-2.5 hover:border-black"
                  >
                    <span className="min-w-0">
                      <Market code={wave.market} size={20} />
                      <span className="pf-small pf-muted block">
                        Due {day(wave.questionsDue)} · Bookings: {wave.bookings}
                      </span>
                    </span>
                    <span className="pf-small whitespace-nowrap font-bold">Questions: {wave.questions}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pf-empty mt-4">No deadlines in the next 3 weeks.</p>
          )}
        </section>
      </div>
    </>
  );
}
