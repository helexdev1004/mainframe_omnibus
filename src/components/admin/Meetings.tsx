"use client";

import { useState } from "react";
import { LANGUAGES, isLocale } from "@/i18n/config";
import { api } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import type { AdminMeeting } from "@/platform/core/types";
import { Check } from "../Icons";
import { Mail } from "../platform/icons";
import { LoadProblem, Loading } from "../platform/ui";
import { errorMessage, Head, moment, type AdminView } from "./common";

const FORMATS = { video: "Video call", phone: "Phone call" } as const;

const languageName = (code: string) => (isLocale(code) ? LANGUAGES[code].label : code);

/** An email to the visitor, ready in the admin's own mail program. */
const replyLink = (meeting: AdminMeeting) =>
  `mailto:${meeting.email}?subject=${encodeURIComponent("Your meeting with mainframe")}`;

function MeetingCard({
  meeting,
  onDone,
  toast,
}: {
  meeting: AdminMeeting;
  onDone: () => void;
  toast: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const name = `${meeting.firstName} ${meeting.lastName}`;

  const arrange = async () => {
    setBusy(true);
    setFailure(null);
    try {
      await api("POST /admin/meetings/update", { id: meeting.id, status: "arranged" });
      toast(`The meeting with ${name} is marked as arranged.`);
      onDone();
    } catch (error) {
      setFailure(errorMessage(error));
      setBusy(false);
    }
  };

  return (
    <article className="pf-card">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10">
        <div>
          <h2 className="text-[21px] font-bold tracking-[-0.015em]">{name}</h2>
          <p className="pf-small pf-muted">Received {moment(meeting.createdAt)}</p>
          <dl className="mt-4 grid gap-2.5 text-[14.5px]">
            {[
              ["Company", meeting.company],
              ["Email", meeting.email],
              ["Phone", meeting.phone || "—"],
              ["Format", FORMATS[meeting.format]],
              ["When suits them", meeting.times || "—"],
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
          <div className="mt-auto pt-5">
            {failure && <p className="field-error mb-3">{failure}</p>}
            <div className="flex flex-wrap gap-3">
              <a href={replyLink(meeting)} className="btn btn-sun pf-btn">
                <Mail size={17} />
                Reply by email
              </a>
              <button type="button" className="btn pf-btn-plain pf-btn" disabled={busy} onClick={arrange}>
                {busy ? <span className="pf-spinner" /> : <Check size={17} strokeWidth={2.6} />}
                Mark as arranged
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Requests from the "Book a meeting" page. */
export default function Meetings({ toast, refreshCounts }: AdminView) {
  const state = useLoad<{ meetings: AdminMeeting[] }>("GET /admin/meetings");
  const [failure, setFailure] = useState<string | null>(null);

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  const pending = state.data.meetings.filter((meeting) => meeting.status === "pending");
  const arranged = state.data.meetings.filter((meeting) => meeting.status === "arranged");
  const done = () => {
    void state.reload();
    refreshCounts();
  };

  const reopen = async (meeting: AdminMeeting) => {
    setFailure(null);
    try {
      await api("POST /admin/meetings/update", { id: meeting.id, status: "pending" });
      done();
    } catch (error) {
      setFailure(errorMessage(error));
    }
  };

  return (
    <>
      <Head
        title="Meeting requests"
        lede="People who asked to meet the team through the “Book a meeting” page. Reply to agree a time, then mark the request as arranged."
      />

      {pending.length ? (
        <div className="pf-stack">
          {pending.map((meeting) => (
            <MeetingCard key={meeting.id} meeting={meeting} onDone={done} toast={toast} />
          ))}
        </div>
      ) : (
        <p className="pf-empty">No meeting requests are waiting.</p>
      )}

      {arranged.length > 0 && (
        <section className="pf-section pf-card">
          <h2 className="pf-h2 mb-4">Arranged</h2>
          {failure && <p className="field-error mb-3">{failure}</p>}
          <div className="pf-table-wrap">
            <table className="pf-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Email</th>
                  <th>Arranged by</th>
                  <th>When</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {arranged.map((meeting) => (
                  <tr key={meeting.id}>
                    <td>
                      <strong>
                        {meeting.firstName} {meeting.lastName}
                      </strong>
                    </td>
                    <td>{meeting.company}</td>
                    <td>{meeting.email}</td>
                    <td>{meeting.handledBy ?? ""}</td>
                    <td className="pf-nowrap">{meeting.handledAt ? moment(meeting.handledAt) : ""}</td>
                    <td className="pf-num">
                      <button type="button" className="pf-text-btn" onClick={() => reopen(meeting)}>
                        Move back to waiting
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
