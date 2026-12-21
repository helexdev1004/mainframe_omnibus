"use client";

import { useState } from "react";
import { api } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import { daysBetween } from "@/platform/core/dates";
import type { AdminDashboard, AdminNotification } from "@/platform/core/types";
import { longDate, meetingTime, monthYear } from "@/platform/format";
import Flag from "../Flag";
import {
  ArrowRight,
  Calendar,
  Chat,
  Check,
  Close,
  Euro,
  Globe,
  Inbox,
  Layers,
  Pencil,
  People,
  Trash,
  UserCheck,
} from "../Icons";
import { LoadProblem, Loading } from "../platform/ui";
import { ConfirmDelete, day, errorMessage, euros, Head, Market, marketName, moment, type AdminView } from "./common";

type Target = Record<string, string>;
type IconType = typeof Inbox;

/** "Waves" or "wave", with the number in front. */
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** "a, b and c" */
const listed = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}` : (items[0] ?? "");

/* ---- notifications ---- */
const KIND_ICON: Record<AdminNotification["kind"], IconType> = {
  "request.new": Inbox,
  "meeting.new": Calendar,
  "booking.new": Check,
  "questions.added": Chat,
  "questions.updated": Pencil,
  "questions.removed": Trash,
  "booking.cancelled": Close,
  "user.activated": UserCheck,
  "waveRequest.new": Globe,
  "waveRequest.withdrawn": Close,
};

/** A wave request's market and start, in bold: "Canada, from 1 February 2027". */
const requestedWave = (detail: Record<string, string>) => (
  <strong className="pf-feed-wave">
    {detail.market !== "other" && <Flag code={detail.market} size={15} />}
    {detail.market === "other" ? "another market" : marketName(detail.market)},{" "}
    {detail.startDate ? `from ${longDate(detail.startDate, "en")}` : monthYear(`${detail.month}-01`, "en")}
  </strong>
);

/** What a notification says (names in bold), a line under it, and where it leads. */
function describe(item: AdminNotification): { body: React.ReactNode; meta?: string; target: Target } {
  const detail = item.detail;
  // a wave's notifications carry its start; a wave request has a month instead
  const wave = detail.market && detail.start ? (
    <strong className="pf-feed-wave">
      <Flag code={detail.market} size={15} />
      {marketName(detail.market)}, {monthYear(detail.start, "en")}
    </strong>
  ) : null;
  const toWave = { tab: "waves", id: detail.waveId ?? "" };
  switch (item.kind) {
    case "request.new":
      return {
        body: (
          <>
            <strong>{detail.name}</strong> asked for access
          </>
        ),
        meta: detail.company,
        target: { tab: "requests" },
      };
    case "meeting.new":
      return {
        body: detail.startsAt ? (
          <>
            <strong>{detail.name}</strong> booked a meeting
          </>
        ) : (
          <>
            <strong>{detail.name}</strong> would like a meeting
          </>
        ),
        meta: detail.startsAt
          ? `${detail.company} · ${meetingTime(detail.startsAt, "en")}`
          : `${detail.company} · wrote when suits them`,
        target: { tab: "meetings" },
      };
    case "booking.new":
      return {
        body: (
          <>
            <strong>{detail.group}</strong> booked {wave}
          </>
        ),
        meta: `Booked by ${detail.by} · Questions: ${detail.questions}`,
        target: toWave,
      };
    case "questions.added":
      return {
        body: (
          <>
            <strong>{detail.by}</strong> added a question to {wave}
          </>
        ),
        meta: `${detail.group} · Questions now: ${detail.questions}`,
        target: toWave,
      };
    case "questions.updated":
      return {
        body: (
          <>
            <strong>{detail.by}</strong> changed question {detail.position} of {wave}
          </>
        ),
        meta: detail.group,
        target: toWave,
      };
    case "questions.removed":
      return {
        body: (
          <>
            <strong>{detail.by}</strong> removed question {detail.position} of {wave}
          </>
        ),
        meta: `${detail.group} · Questions now: ${detail.questions}`,
        target: toWave,
      };
    case "booking.cancelled":
      return {
        body: (
          <>
            <strong>{detail.by}</strong> cancelled the booking of {wave}
          </>
        ),
        meta: detail.group,
        target: toWave,
      };
    case "user.activated":
      return {
        body: (
          <>
            <strong>{detail.name}</strong> activated their account
          </>
        ),
        target: { tab: "clients" },
      };
    case "waveRequest.new":
      return {
        body: (
          <>
            <strong>{detail.by}</strong> requested a wave in {requestedWave(detail)}
          </>
        ),
        meta: detail.note ? `${detail.group} · “${detail.note.slice(0, 80)}”` : detail.group,
        target: { tab: "requests" },
      };
    case "waveRequest.withdrawn":
      return {
        body: (
          <>
            <strong>{detail.by}</strong> withdrew their request for a wave in {requestedWave(detail)}
          </>
        ),
        meta: `${detail.group} · no answer needed`,
        target: { tab: "requests" },
      };
  }
}

// days and times as the reader's clock has them
const localDay = (date: Date) => date.toLocaleDateString("en-CA");
const clock = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

function dayLabel(iso: string, now: Date) {
  const date = new Date(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (localDay(date) === localDay(now)) return "Today";
  if (localDay(date) === localDay(yesterday)) return "Yesterday";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  }).format(date);
}

/** The notifications in runs of one day each: Today, Yesterday, Mon 14 Dec … */
function byDay(items: AdminNotification[]) {
  const now = new Date();
  const days: { label: string; items: AdminNotification[] }[] = [];
  for (const item of items) {
    const label = dayLabel(item.at, now);
    const last = days[days.length - 1];
    if (last?.label === label) last.items.push(item);
    else days.push({ label, items: [item] });
  }
  return days;
}

/* ---- the numbers ---- */
function Stat({
  label,
  value,
  icon: Icon,
  alert,
  onOpen,
}: {
  label: string;
  value: string | number;
  icon: IconType;
  alert?: boolean;
  onOpen: () => void;
}) {
  return (
    <button type="button" className="pf-stat" data-alert={alert || undefined} onClick={onOpen}>
      <span className="pf-stat-icon">
        <Icon size={18} />
      </span>
      <ArrowRight size={16} className="pf-stat-go" />
      <span className="pf-label">{label}</span>
      <span className="pf-stat-value">{value}</span>
    </button>
  );
}

/** Morning, afternoon or evening, by the reader's clock. */
function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

// a wave enters "due soon" three weeks before its questions are due
const DUE_WINDOW = 21;

export default function Dashboard({ me, route, refreshCounts }: AdminView) {
  const state = useLoad<AdminDashboard>("GET /admin/dashboard");
  const [failure, setFailure] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  const { stats, notifications, unread, deadlines, today } = state.data;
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

  const waiting = [
    stats.pendingRequests > 0 && plural(stats.pendingRequests, "access request", "access requests"),
    stats.pendingMeetings > 0 && plural(stats.pendingMeetings, "meeting request", "meeting requests"),
    unread > 0 && plural(unread, "new notification", "new notifications"),
  ].filter((item): item is string => Boolean(item));
  const summary =
    (waiting.length ? `Waiting for you: ${listed(waiting)}.` : "Nothing is waiting for you.") +
    (deadlines.length
      ? ` Questions are due within 3 weeks in ${plural(deadlines.length, "wave", "waves")}.`
      : " No questions are due in the next 3 weeks.");
  const date = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <>
      <Head
        eyebrow={`Dashboard · ${date}`}
        title={
          <>
            {greeting()}, <span className="pf-accent">{me.firstName}</span>
          </>
        }
        lede={summary}
      >
        {stats.pendingRequests > 0 ? (
          <a {...route.link({ tab: "requests" })} className="btn btn-sun pf-btn">
            <Inbox size={17} />
            Review requests
          </a>
        ) : (
          <a {...route.link({ tab: "bookings" })} className="btn btn-sun pf-btn">
            See the bookings
            <ArrowRight size={17} />
          </a>
        )}
        <a {...route.link({ tab: "waves" })} className="btn btn-ink pf-btn">
          Waves
        </a>
      </Head>

      <div className="pf-stats">
        <Stat
          label="Access requests waiting"
          value={stats.pendingRequests}
          icon={Inbox}
          alert={stats.pendingRequests > 0}
          onOpen={() => go({ tab: "requests" })}
        />
        <Stat label="Waves open for booking" value={stats.openWaves} icon={Layers} onOpen={() => go({ tab: "waves" })} />
        <Stat label="Bookings in upcoming waves" value={stats.bookings} icon={Check} onOpen={() => go({ tab: "bookings" })} />
        <Stat label="Booked, excl. VAT" value={euros(stats.bookedCents)} icon={Euro} onOpen={() => go({ tab: "bookings" })} />
        <Stat label="Client accounts" value={stats.clients} icon={People} onOpen={() => go({ tab: "clients" })} />
        <Stat
          label={stats.pendingMeetings > 0 ? "Meetings · requests waiting" : "Upcoming meetings"}
          value={stats.pendingMeetings > 0 ? stats.pendingMeetings : stats.upcomingMeetings}
          icon={Calendar}
          alert={stats.pendingMeetings > 0}
          onOpen={() => go({ tab: "meetings" })}
        />
        <Stat label="Upcoming waves" value={stats.upcomingWaves} icon={Globe} onOpen={() => go({ tab: "waves" })} />
        <Stat label="Questions in upcoming waves" value={stats.questions} icon={Chat} onOpen={() => go({ tab: "bookings" })} />
      </div>

      <div className="pf-split pf-section">
        <section className="pf-card pf-primary" aria-labelledby="ad-feed">
          <div className="pf-section-head">
            <h2 id="ad-feed" className="pf-h2">
              Notifications {unread > 0 && <span className="pf-chip ml-1" data-tone="sun">New: {unread}</span>}
            </h2>
            <span className="inline-flex gap-4">
              {unread > 0 && (
                <button type="button" className="pf-text-btn" onClick={readAll}>
                  Mark all as read
                </button>
              )}
              {notifications.length > 0 && (
                <button type="button" className="pf-text-btn pf-text-danger" onClick={() => setClearing(true)}>
                  Clear all
                </button>
              )}
            </span>
          </div>
          {failure && <p className="field-error">{failure}</p>}
          {notifications.length ? (
            <ol className="pf-days">
              {byDay(notifications).map((group) => (
                <li key={group.label}>
                  <p className="pf-days-label">{group.label}</p>
                  <ul className="pf-feed">
                    {group.items.map((item) => {
                      const Icon = KIND_ICON[item.kind];
                      const { body, meta } = describe(item);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            className="pf-feed-item w-full"
                            data-unread={!item.read || undefined}
                            data-kind={item.kind}
                            onClick={() => open(item)}
                          >
                            <span className="pf-feed-icon">
                              <Icon size={16} strokeWidth={2.1} />
                            </span>
                            <span className="pf-feed-text">
                              <span className="block">{body}</span>
                              {meta && <span className="pf-feed-meta">{meta}</span>}
                            </span>
                            <time dateTime={item.at} title={moment(item.at)}>
                              {clock(item.at)}
                            </time>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ol>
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
            <ul className="pf-due">
              {deadlines.map((wave) => {
                const left = daysBetween(today, wave.questionsDue);
                const passed = Math.min(1, Math.max(0.04, (DUE_WINDOW - left) / DUE_WINDOW));
                return (
                  <li key={wave.id}>
                    <a {...route.link({ tab: "waves", id: wave.id })} className="pf-due-item">
                      <span className="pf-due-top">
                        <Market code={wave.market} size={20} />
                        <span className="pf-due-left" data-soon={left <= 7 || undefined}>
                          {left <= 0 ? "Due today" : plural(left, "day left", "days left")}
                        </span>
                      </span>
                      <span className="pf-due-bar" aria-hidden>
                        <span style={{ width: `${passed * 100}%` }} />
                      </span>
                      <span className="pf-small pf-muted">
                        Due {day(wave.questionsDue)} · Bookings: {wave.bookings} · Questions: {wave.questions}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="pf-empty mt-4">No deadlines in the next 3 weeks.</p>
          )}
        </section>
      </div>

      <ConfirmDelete
        open={clearing}
        onClose={() => setClearing(false)}
        title="Clear all notifications?"
        confirm="Clear notifications"
        onConfirm={async () => {
          await api("POST /admin/notifications/clear");
          setClearing(false);
          await state.reload();
          refreshCounts();
        }}
      >
        <p className="pf-muted">
          The list empties; requests, meetings and bookings themselves stay on their pages. New notifications arrive as
          before.
        </p>
      </ConfirmDelete>
    </>
  );
}
