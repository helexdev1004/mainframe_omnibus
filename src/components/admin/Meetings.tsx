"use client";

import { useId, useState } from "react";
import { LANGUAGES, isLocale } from "@/i18n/config";
import { api } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import { todayIn } from "@/platform/core/dates";
import type { AdminMeeting, MeetingSlots } from "@/platform/core/types";
import { meetingTime } from "@/platform/format";
import { BASE_PATH } from "@/platform/mode";
import { Check } from "../Icons";
import { Mail } from "../platform/icons";
import MonthBoard from "../platform/MonthBoard";
import { Dialog, LoadProblem, Loading, Note } from "../platform/ui";
import { ConfirmDelete, errorMessage, Failure, Head, moment, type AdminView } from "./common";

const FORMATS = { video: "Video call", phone: "Phone call" } as const;
const ZONE = "Europe/Brussels";

const languageName = (code: string) => (isLocale(code) ? LANGUAGES[code].label : code);

/** An email to the visitor, ready in the admin's own mail program. */
const replyLink = (meeting: AdminMeeting) =>
  `mailto:${meeting.email}?subject=${encodeURIComponent("Your meeting with mainframe")}`;

/** "09:30", in the team's time zone. */
const clock = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: ZONE }).format(new Date(iso));

const cardId = (meeting: AdminMeeting) => `meeting-${meeting.id}`;

function MeetingCard({
  meeting,
  onArrange,
  onCancel,
  onDelete,
  busy,
}: {
  meeting: AdminMeeting;
  /** for a request without a time: the team agreed one by email */
  onArrange?: () => void;
  /** for a booked meeting */
  onCancel?: () => void;
  onDelete: () => void;
  busy: boolean;
}) {
  const name = `${meeting.firstName} ${meeting.lastName}`;
  return (
    <article id={cardId(meeting)} className="pf-card scroll-mt-28">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10">
        <div>
          {meeting.startsAt && (
            <p className="mb-3 flex flex-wrap gap-2">
              <span className="pf-chip" data-tone="sun">
                {meetingTime(meeting.startsAt, "en")}
              </span>
              {meeting.source === "cal" && (
                <span className="pf-chip" data-tone="soft">
                  Booked on Cal.com
                </span>
              )}
            </p>
          )}
          <h2 className="text-[21px] font-bold tracking-[-0.015em]">{name}</h2>
          <p className="pf-small pf-muted">
            {meeting.startsAt ? "Booked" : "Received"} {moment(meeting.createdAt)}
          </p>
          <dl className="mt-4 grid gap-2.5 text-[14.5px]">
            {[
              ["Company", meeting.company],
              ["Email", meeting.email],
              ["Phone", meeting.phone || "—"],
              ["Format", FORMATS[meeting.format]],
              ...(meeting.startsAt ? [] : [["When suits them", meeting.times || "—"]]),
              ["Language", languageName(meeting.locale)],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[130px_minmax(0,1fr)] gap-3">
                <dt className="pf-muted font-semibold">{label}</dt>
                <dd className="font-bold [overflow-wrap:anywhere]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-col">
          <p className="pf-label">What they would like to discuss</p>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-[1.55] [overflow-wrap:anywhere]">
            {meeting.topic || <span className="pf-muted">Nothing written.</span>}
          </p>
          {meeting.source === "cal" ? (
            <p className="pf-small pf-muted mt-3">
              Cal.com sent them the confirmation and the Teams link. To move or cancel it, do so in Cal.com: this page
              follows.
            </p>
          ) : (
            meeting.startsAt &&
            meeting.format === "video" && (
              <p className="pf-small pf-muted mt-3">They expect an email with the link to join the call.</p>
            )
          )}
          <div className="mt-auto flex flex-wrap gap-3 pt-5">
            <a href={replyLink(meeting)} className="btn btn-sun pf-btn">
              <Mail size={17} />
              {meeting.source === "site" && meeting.startsAt && meeting.format === "video" ? "Email the link" : "Reply by email"}
            </a>
            {onArrange && (
              <button type="button" className="btn pf-btn-plain pf-btn" disabled={busy} onClick={onArrange}>
                <Check size={17} strokeWidth={2.6} />
                Mark as arranged
              </button>
            )}
            {onCancel && (
              <button type="button" className="btn pf-btn-danger pf-btn" disabled={busy} onClick={onCancel}>
                Cancel meeting
              </button>
            )}
            <button type="button" className="pf-text-btn pf-text-danger ml-auto self-center" onClick={onDelete}>
              Delete
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

const STATUS = {
  booked: { label: "Past", tone: "soft" },
  arranged: { label: "Arranged by email", tone: "good" },
  cancelled: { label: "Cancelled", tone: "bad" },
  pending: { label: "Waiting", tone: "sun" },
} as const;

/** Meetings booked in the calendar, and requests that still need a time. */
export default function Meetings({ toast, refreshCounts, route }: AdminView) {
  const state = useLoad<{ meetings: AdminMeeting[]; settings: MeetingSlots; calReceived: number }>(
    "GET /admin/meetings",
  );
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<AdminMeeting | null>(null);
  const [deleting, setDeleting] = useState<AdminMeeting | null>(null);
  const [notify, setNotify] = useState(true);
  const notifyId = useId();

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  const now = new Date().toISOString();
  const { meetings, settings, calReceived } = state.data;
  // where Cal.com sends its bookings: this site's address (the trailing slash matters)
  const webhookUrl = `${window.location.origin}${BASE_PATH}/api/webhooks/cal/`;
  const pending = meetings.filter((meeting) => meeting.status === "pending");
  const upcoming = meetings
    .filter((meeting) => meeting.status === "booked" && meeting.startsAt && meeting.startsAt >= now)
    .sort((a, b) => (a.startsAt ?? "").localeCompare(b.startsAt ?? ""));
  const history = meetings.filter((meeting) => !pending.includes(meeting) && !upcoming.includes(meeting));
  const freeTimes = settings.days.reduce((sum, day) => sum + day.times.length, 0);

  const update = async (meeting: AdminMeeting, status: "arranged" | "pending" | "cancelled", message: string) => {
    setBusy(true);
    setFailure(null);
    try {
      await api("POST /admin/meetings/update", { id: meeting.id, status, notify: status === "cancelled" && notify });
      toast(message);
      setCancelling(null);
      void state.reload();
      refreshCounts();
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const name = (meeting: AdminMeeting) => `${meeting.firstName} ${meeting.lastName}`;

  return (
    <>
      <Head
        title="Meetings"
        lede="Meetings visitors booked in the calendar on the “Book a meeting” page, and requests that still need a time. Times are Central European Time."
      >
        <a {...route.link({ tab: "settings" })} className="btn pf-btn-plain pf-btn">
          Meeting settings
        </a>
      </Head>

      {settings.link && (
        <Note className="mb-8">
          <p>
            Visitors book meetings on your booking page,{" "}
            <a href={settings.link} target="_blank" rel="noopener noreferrer" className="font-bold underline">
              {settings.link.replace(/^https:\/\//, "")}
            </a>
            , shown inside the “Book a meeting” page.{" "}
            {calReceived > 0
              ? "Cal.com tells the platform about each booking, change and cancellation, so the meetings below match Cal.com."
              : "Nothing has arrived from Cal.com yet. To list its bookings here, add a webhook in Cal.com (Settings → Developer → Webhooks):"}
          </p>
          {calReceived === 0 && (
            <ul className="mt-2 list-disc pl-5">
              <li>
                Subscriber URL: <strong className="[overflow-wrap:anywhere]">{webhookUrl}</strong>
              </li>
              <li>Event triggers: Booking created, Booking rescheduled, Booking cancelled</li>
              <li>Secret: the same text as CAL_WEBHOOK_SECRET in Vercel’s environment variables</li>
            </ul>
          )}
        </Note>
      )}

      {failure && <Failure message={failure} />}

      {pending.length > 0 && (
        <section className="mb-9">
          <h2 className="pf-h2 mb-4">Requests without a time</h2>
          <div className="pf-stack">
            {pending.map((meeting) => (
              <MeetingCard
                key={meeting.id}
                meeting={meeting}
                busy={busy}
                onArrange={() => update(meeting, "arranged", `The meeting with ${name(meeting)} is marked as arranged.`)}
                onDelete={() => setDeleting(meeting)}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="pf-section-head">
          <h2 className="pf-h2">Upcoming meetings</h2>
          <p className="pf-small pf-muted">
            {settings.link
              ? `Booked on Cal.com: ${upcoming.filter((meeting) => meeting.source === "cal").length} upcoming`
              : `Free times visitors can book now: ${freeTimes} · Meeting length: ${settings.minutes} minutes`}
          </p>
        </div>
        <MonthBoard
          locale="en"
          month={todayIn(new Date(), ZONE).slice(0, 7)}
          labels={{ previous: "Previous month", next: "Next month", empty: "No meetings this month." }}
          items={upcoming.map((meeting) => ({
            key: meeting.id,
            day: todayIn(new Date(meeting.startsAt!), ZONE),
            label: `${clock(meeting.startsAt!)} ${name(meeting)}`,
            title: `${meetingTime(meeting.startsAt!, "en")}: ${name(meeting)}, ${meeting.company}`,
            kind: "meeting" as const,
            onOpen: () =>
              document.getElementById(cardId(meeting))?.scrollIntoView({ behavior: "smooth", block: "start" }),
          }))}
        />
        <div className="pf-stack mt-5">
          {upcoming.length ? (
            upcoming.map((meeting) => (
              <MeetingCard
                key={meeting.id}
                meeting={meeting}
                busy={busy}
                // a Cal.com booking is cancelled in Cal.com
                onCancel={meeting.source === "site" ? () => setCancelling(meeting) : undefined}
                onDelete={() => setDeleting(meeting)}
              />
            ))
          ) : (
            <p className="pf-empty">No meetings are booked yet.</p>
          )}
        </div>
      </section>

      {history.length > 0 && (
        <section className="pf-section pf-card">
          <h2 className="pf-h2 mb-4">Past, arranged and cancelled</h2>
          <div className="pf-table-wrap">
            <table className="pf-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {history.map((meeting) => (
                  <tr key={meeting.id}>
                    <td className="pf-nowrap">
                      {meeting.startsAt ? meetingTime(meeting.startsAt, "en") : meeting.times || "—"}
                    </td>
                    <td>
                      <strong>{name(meeting)}</strong>
                      <span className="pf-small pf-muted block">{meeting.email}</span>
                    </td>
                    <td>{meeting.company}</td>
                    <td>
                      <span className="pf-chip" data-tone={STATUS[meeting.status].tone}>
                        {STATUS[meeting.status].label}
                      </span>
                      {meeting.handledBy && <span className="pf-small pf-muted block mt-1">{meeting.handledBy}</span>}
                    </td>
                    <td className="pf-num">
                      <span className="inline-flex gap-4">
                        {meeting.status === "arranged" && (
                          <button
                            type="button"
                            className="pf-text-btn"
                            onClick={() => update(meeting, "pending", `${name(meeting)} is back with the requests.`)}
                          >
                            Move back to waiting
                          </button>
                        )}
                        <button
                          type="button"
                          className="pf-text-btn pf-text-danger"
                          aria-label={`Delete the meeting with ${name(meeting)}`}
                          onClick={() => setDeleting(meeting)}
                        >
                          Delete
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Dialog
        open={cancelling !== null}
        onClose={() => setCancelling(null)}
        title={`Cancel the meeting with ${cancelling ? name(cancelling) : ""}?`}
        closeLabel="Close"
      >
        {cancelling?.startsAt && <p className="font-bold">{meetingTime(cancelling.startsAt, "en")}</p>}
        <p className="pf-muted mt-2">The time becomes free again in the calendar.</p>
        <label className="pf-check mt-4" htmlFor={notifyId}>
          <input id={notifyId} type="checkbox" checked={notify} onChange={(event) => setNotify(event.target.checked)} />
          Email {cancelling?.firstName} that the meeting is cancelled, with a link to book another time
        </label>
        <div className="pf-dialog-actions">
          <button
            type="button"
            className="btn pf-btn-danger pf-btn"
            disabled={busy}
            onClick={() =>
              cancelling && update(cancelling, "cancelled", `The meeting with ${name(cancelling)} is cancelled.`)
            }
          >
            {busy && <span className="pf-spinner" />}
            Cancel meeting
          </button>
          <button type="button" className="btn pf-btn-plain pf-btn" onClick={() => setCancelling(null)}>
            Keep it
          </button>
        </div>
      </Dialog>

      <ConfirmDelete
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Delete the meeting with ${deleting ? name(deleting) : ""}?`}
        confirm="Delete meeting"
        onConfirm={async () => {
          if (!deleting) return;
          await api("POST /admin/meetings/delete", { id: deleting.id });
          setDeleting(null);
          toast(`The meeting with ${name(deleting)} is deleted.`);
          void state.reload();
          refreshCounts();
        }}
      >
        <p className="pf-muted">
          It goes from this list for good. No one is emailed
          {deleting?.source === "cal"
            ? ". It stays booked in Cal.com: cancel it there too, if it is a test."
            : deleting?.status === "booked" && deleting.startsAt && deleting.startsAt >= now
              ? ", and its time becomes free again in the calendar. To tell them, use Cancel meeting instead."
              : "."}
        </p>
      </ConfirmDelete>
    </>
  );
}
