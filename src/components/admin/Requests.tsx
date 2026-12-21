"use client";

import { useId, useState } from "react";
import { LANGUAGES, isLocale } from "@/i18n/config";
import { api } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import type {
  AdminRequest,
  AdminRequests,
  AdminWaveRequest,
  GroupRef,
  GroupSuggestion,
  Settings,
} from "@/platform/core/types";
import { longDate, monthYear } from "@/platform/format";
import Field from "../Field";
import Flag from "../Flag";
import { Check } from "../Icons";
import { Dialog, initials, LoadProblem, Loading, Submit, TextArea } from "../platform/ui";
import WaveForm from "./WaveForm";
import {
  ConfirmDelete,
  errorMessage,
  euros,
  Failure,
  fieldMessage,
  fieldsOf,
  Head,
  marketName,
  moment,
  type AdminView,
} from "./common";

const REASONS: Record<GroupSuggestion["reason"], string> = {
  vat: "same VAT number",
  domain: "same email domain",
  name: "similar company name",
};

const languageName = (code: string) => (isLocale(code) ? LANGUAGES[code].label : code);

function RequestCard({
  request,
  groups,
  onDone,
  onDelete,
  toast,
}: {
  request: AdminRequest;
  groups: GroupRef[];
  onDone: () => void;
  onDelete: () => void;
  toast: (message: string) => void;
}) {
  const id = useId();
  const suggested = request.suggestions[0]?.group.id ?? "";
  const [mode, setMode] = useState<"existing" | "new">(suggested ? "existing" : "new");
  const [groupId, setGroupId] = useState(suggested || groups[0]?.id || "");
  const [groupName, setGroupName] = useState(request.company);
  const [groupVat, setGroupVat] = useState(request.vat);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);
  const name = `${request.firstName} ${request.lastName}`;

  const approve = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailure(null);
    setFields({});
    try {
      await api(
        "POST /admin/requests/approve",
        mode === "existing" ? { id: request.id, groupId } : { id: request.id, groupName, groupVat },
      );
      toast(`${name} is approved. An activation link has been emailed.`);
      onDone();
    } catch (error) {
      setFields(fieldsOf(error));
      setFailure(errorMessage(error));
      setBusy(false);
    }
  };

  const decline = async () => {
    setBusy(true);
    setFailure(null);
    try {
      await api("POST /admin/requests/reject", { id: request.id, note, notify });
      setDeclining(false);
      toast(`The request from ${name} is declined.`);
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
          <div className="pf-who">
            <span className="pf-initials pf-initials-lg">{initials(name)}</span>
            <div className="min-w-0">
              <h2 className="text-[21px] font-bold tracking-[-0.015em]">{name}</h2>
              <p className="pf-small pf-muted">Received {moment(request.createdAt)}</p>
            </div>
          </div>
          <dl className="mt-4 grid gap-2.5 text-[14.5px]">
            {[
              ["Company", request.company],
              ["Email", request.email],
              ["VAT / Tax ID", request.vat],
              ["Language", languageName(request.locale)],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[120px_minmax(0,1fr)] gap-3">
                <dt className="pf-muted font-semibold">{label}</dt>
                <dd className="font-bold [overflow-wrap:anywhere]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <form noValidate onSubmit={approve} className="pf-compact">
          <p className="pf-label">Client group</p>
          <p className="pf-small pf-muted mt-1">
            Colleagues from one company share a group: they see each other&rsquo;s bookings and share the price.
          </p>

          {request.suggestions.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {request.suggestions.map((suggestion) => (
                <button
                  key={suggestion.group.id}
                  type="button"
                  className="pf-chip"
                  data-tone={mode === "existing" && groupId === suggestion.group.id ? "sun" : undefined}
                  onClick={() => {
                    setMode("existing");
                    setGroupId(suggestion.group.id);
                  }}
                >
                  {mode === "existing" && groupId === suggestion.group.id && <Check size={13} strokeWidth={3} />}
                  {suggestion.group.name} · {REASONS[suggestion.reason]}
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 grid gap-3">
            <label className="pf-check">
              <input
                type="radio"
                name={`${id}-mode`}
                checked={mode === "existing"}
                disabled={!groups.length}
                onChange={() => setMode("existing")}
              />
              Add to an existing group
            </label>
            {mode === "existing" && (
              <select
                aria-label="Existing group"
                className="field-select"
                value={groupId}
                onChange={(event) => setGroupId(event.target.value)}
              >
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </select>
            )}
            <label className="pf-check">
              <input
                type="radio"
                name={`${id}-mode`}
                checked={mode === "new"}
                onChange={() => setMode("new")}
              />
              Create a new group
            </label>
            {mode === "new" && (
              <div className="pf-form-grid" data-cols="2">
                <Field
                  id={`${id}-group-name`}
                  name="groupName"
                  label="Group name"
                  value={groupName}
                  maxLength={120}
                  onChange={(event) => setGroupName(event.target.value)}
                  error={fieldMessage(fields.groupName)}
                />
                <Field
                  id={`${id}-group-vat`}
                  name="groupVat"
                  label="VAT / Tax ID"
                  value={groupVat}
                  maxLength={40}
                  onChange={(event) => setGroupVat(event.target.value)}
                  error={fieldMessage(fields.groupVat)}
                />
              </div>
            )}
          </div>

          <Failure message={failure} />
          <div className="mt-5 flex flex-wrap gap-3">
            <Submit busy={busy} className="btn btn-sun pf-btn">
              {!busy && <Check size={17} strokeWidth={2.6} />}
              Approve and send activation link
            </Submit>
            <button type="button" className="btn pf-btn-danger pf-btn" onClick={() => setDeclining(true)}>
              Decline
            </button>
            <button type="button" className="pf-text-btn pf-text-danger ml-auto self-center" onClick={onDelete}>
              Delete request
            </button>
          </div>
        </form>
      </div>

      <Dialog open={declining} onClose={() => setDeclining(false)} title={`Decline ${name}?`} closeLabel="Close">
        <div className="grid gap-4">
          <TextArea
            id={`${id}-note`}
            label="Message"
            optional="optional"
            hint="Added to the email, if one is sent. Also kept with the request."
            rows={3}
            maxLength={1000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <label className="pf-check">
            <input type="checkbox" checked={notify} onChange={(event) => setNotify(event.target.checked)} />
            Email {request.firstName} that the request was declined
          </label>
        </div>
        <Failure message={failure} />
        <div className="pf-dialog-actions">
          <button type="button" className="btn pf-btn-danger pf-btn" disabled={busy} onClick={decline}>
            {busy && <span className="pf-spinner" />}
            Decline request
          </button>
          <button type="button" className="btn pf-btn-plain pf-btn" onClick={() => setDeclining(false)}>
            Cancel
          </button>
        </div>
      </Dialog>
    </article>
  );
}

/** "Spain, from 21 January 2027" ("Spain, March 2027" for a request made before start dates). */
const whereOf = (request: AdminWaveRequest) =>
  `${request.market === "other" ? "Another market" : marketName(request.market)}, ${
    request.startDate ? `from ${longDate(request.startDate, "en")}` : monthYear(`${request.month}-01`, "en")
  }`;

/** "Price shown: 470.00 € for the first 3 questions, 95.00 € each additional question" */
const quoteOf = (request: AdminWaveRequest) =>
  request.quote &&
  `Price shown: ${euros(request.quote.basePriceCents)} for the first ${request.quote.includedQuestions} questions, ${euros(
    request.quote.extraPriceCents,
  )} for each additional question`;

type Answer = { request: AdminWaveRequest; outcome: "approved" | "declined" };

/**
 * Approving a request with the wave already open in its market, or declining
 * it, and the email that tells the client: the admin's message, and a link
 * to the wave when it is approved. A declined request's email is the admin's
 * answer, so it needs one.
 */
function AnswerRequest({
  answer,
  onClose,
  onDone,
}: {
  answer: Answer | null;
  onClose: () => void;
  onDone: (answer: Answer, emailed: boolean) => void;
}) {
  const id = useId();
  const [email, setEmail] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!answer) return;
    setBusy(true);
    setFailure(null);
    setFields({});
    try {
      await api("POST /admin/wave-requests/done", {
        id: answer.request.id,
        done: true,
        outcome: answer.outcome,
        email,
        note: email ? note : "",
      });
      onDone(answer, email);
    } catch (error) {
      setFields(fieldsOf(error));
      setFailure(errorMessage(error));
      setBusy(false);
    }
  };

  const request = answer?.request;
  const approve = answer?.outcome === "approved";
  const market = request && (request.market === "other" ? "that market" : marketName(request.market));
  return (
    <Dialog
      open={answer !== null}
      onClose={onClose}
      title={request ? `${approve ? "Approve" : "Decline"} ${whereOf(request)}?` : ""}
      closeLabel="Close"
    >
      {request && (
        <form noValidate onSubmit={submit} className="grid gap-4">
          <p className="pf-muted">
            {approve && request.openWave
              ? `The wave in ${market} with fieldwork in ${monthYear(request.openWave.fieldworkStart, "en")} is open for booking: it answers this request. The client sees the request approved, and can book that wave.`
              : `The client sees the request as not scheduled. The email needs your answer: for example, why the wave is not possible, or when it might be.`}
          </p>
          <label className="pf-check">
            <input type="checkbox" checked={email} onChange={(event) => setEmail(event.target.checked)} />
            {approve
              ? `Email ${request.by.name} that the request is approved, with a link to the wave`
              : `Email ${request.by.name} the answer`}
          </label>
          {email && (
            <TextArea
              id={`${id}-note`}
              label="Message"
              optional={approve ? "optional" : undefined}
              hint="Added to the email as you write it, and shown with the request on the client's dashboard. The rest of the email is in the client's language."
              rows={4}
              maxLength={1000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              error={fieldMessage(fields.note)}
            />
          )}
          <Failure message={failure} />
          <div className="pf-dialog-actions">
            <Submit busy={busy} className={approve ? "btn btn-sun pf-btn" : "btn pf-btn-danger pf-btn"}>
              {!busy && approve && <Check size={17} strokeWidth={2.6} />}
              {approve ? (email ? "Approve and email" : "Approve") : email ? "Decline and email" : "Decline"}
            </Submit>
            <button type="button" className="btn pf-btn-plain pf-btn" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

const OUTCOMES = {
  approved: ["Approved", "good"],
  declined: ["Declined", "bad"],
  withdrawn: ["Withdrawn by the client", "soft"],
  answered: ["Answered", "soft"],
} as const;

/**
 * Clients' requests for a wave in a market that has none ("Request a wave"
 * in the portal), with the start they would like and the price they were
 * shown. Each waits for approval: approving it schedules the wave (the form
 * starts from the request) or points to the wave already open in its market;
 * declining it tells the client why. The client sees where it stands on
 * their dashboard, and can be emailed the answer.
 */
function WaveRequests({
  requests,
  today,
  defaults,
  onChanged,
  toast,
}: {
  requests: AdminWaveRequest[];
  today: string;
  defaults: Settings;
  onChanged: () => void;
  toast: (message: string) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminWaveRequest | null>(null);
  const [answering, setAnswering] = useState<Answer | null>(null);
  const [scheduling, setScheduling] = useState<AdminWaveRequest | null>(null);
  const waiting = requests.filter((request) => request.status === "new");
  const answered = requests.filter((request) => request.status === "done");

  const reopen = async (request: AdminWaveRequest) => {
    setBusy(request.id);
    setFailure(null);
    try {
      await api("POST /admin/wave-requests/done", { id: request.id, done: false });
      toast(`${whereOf(request)}: waiting again.`);
      onChanged();
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="pf-section" aria-labelledby="pf-wave-requests">
      <h2 id="pf-wave-requests" className="pf-h2">
        Wave requests
      </h2>
      <p className="pf-small pf-muted mt-1 mb-4">
        Clients asking for a wave in a market that has none, from a start date of their choice, at the standard price.
        Each waits for your approval, and the client sees it so on their dashboard. Approve it by creating the wave: the
        form starts from the request, and you set the other dates. Or decline it. The client can be emailed your answer.
      </p>
      <Failure message={failure} />

      {waiting.length ? (
        <div className="pf-stack">
          {waiting.map((request) => (
            <article key={request.id} className="pf-card">
              <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[19px] font-bold tracking-[-0.015em]">
                    {request.market !== "other" && <Flag code={request.market} size={22} />}
                    {whereOf(request)}
                  </p>
                  <p className="pf-small pf-muted mt-1">
                    {request.by.name} · {request.group.name} ·{" "}
                    <a className="underline" href={`mailto:${request.email}`}>
                      {request.email}
                    </a>{" "}
                    · {moment(request.createdAt)}
                  </p>
                  {request.quote && <p className="pf-small mt-2 font-semibold">{quoteOf(request)}</p>}
                  {request.note && <p className="mt-3 whitespace-pre-line text-[15px]">{request.note}</p>}
                  {request.openWave && (
                    <p className="mt-3">
                      <span className="pf-chip" data-tone="good">
                        <Check size={13} strokeWidth={3} />
                        Wave open for booking: {monthYear(request.openWave.fieldworkStart, "en")}
                      </span>
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" className="btn btn-sun pf-btn-sm" onClick={() => setScheduling(request)}>
                    <Check size={15} strokeWidth={2.6} />
                    Approve: create the wave
                  </button>
                  {request.openWave && (
                    <button
                      type="button"
                      className="btn pf-btn-plain pf-btn-sm"
                      onClick={() => setAnswering({ request, outcome: "approved" })}
                    >
                      Approve with the open wave
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn pf-btn-plain pf-btn-sm"
                    onClick={() => setAnswering({ request, outcome: "declined" })}
                  >
                    Decline
                  </button>
                  <button type="button" className="pf-text-btn pf-text-danger" onClick={() => setDeleting(request)}>
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="pf-empty">No wave requests are waiting.</p>
      )}

      {answered.length > 0 && (
        <div className="pf-card mt-4">
          <h3 className="pf-label mb-3">Done</h3>
          <div className="pf-table-wrap">
            <table className="pf-table">
              <thead>
                <tr>
                  <th>Market and start</th>
                  <th>Client</th>
                  <th>Requested</th>
                  <th>Answer</th>
                  <th>By</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {answered.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <strong>{whereOf(request)}</strong>
                      {request.note && <span className="pf-small pf-muted mt-1 block">{request.note}</span>}
                    </td>
                    <td>
                      {request.by.name}
                      <span className="pf-small pf-muted block">{request.group.name}</span>
                    </td>
                    <td className="pf-nowrap">{moment(request.createdAt)}</td>
                    <td>
                      {(() => {
                        const [label, tone] = OUTCOMES[request.outcome ?? "answered"];
                        return (
                          <span className="pf-chip" data-tone={tone}>
                            {label}
                          </span>
                        );
                      })()}
                      {request.wave && (
                        <span className="pf-small pf-muted mt-1 block">
                          Wave: {monthYear(request.wave.fieldworkStart, "en")}
                        </span>
                      )}
                      {request.answer && (
                        <span className="pf-small pf-muted mt-1 block max-w-[28rem] whitespace-pre-line">
                          Message to the client: {request.answer}
                        </span>
                      )}
                    </td>
                    <td>
                      {request.handledBy ?? ""}
                      {request.handledAt && <span className="pf-small pf-muted block">{moment(request.handledAt)}</span>}
                    </td>
                    <td className="pf-nowrap text-right">
                      {/* the client no longer wants a withdrawn request: it is not reopened */}
                      {request.outcome !== "withdrawn" && (
                        <>
                          <button
                            type="button"
                            className="pf-text-btn"
                            disabled={busy === request.id}
                            onClick={() => reopen(request)}
                          >
                            Reopen
                          </button>{" "}
                        </>
                      )}
                      <button type="button" className="pf-text-btn pf-text-danger" onClick={() => setDeleting(request)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDelete
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Delete the request for ${deleting ? whereOf(deleting) : ""}?`}
        confirm="Delete request"
        onConfirm={async () => {
          if (!deleting) return;
          await api("POST /admin/wave-requests/delete", { id: deleting.id });
          setDeleting(null);
          toast("The wave request is deleted.");
          onChanged();
        }}
      >
        <p className="pf-muted">It goes from this list and from the client&rsquo;s portal. No one is emailed.</p>
      </ConfirmDelete>

      <AnswerRequest
        key={answering ? `${answering.request.id} ${answering.outcome}` : "none"}
        answer={answering}
        onClose={() => setAnswering(null)}
        onDone={({ request, outcome }, emailed) => {
          setAnswering(null);
          toast(
            `${whereOf(request)}: ${outcome === "approved" ? "approved" : "declined"}.${
              emailed ? ` ${request.by.name} has been emailed.` : ""
            }`,
          );
          onChanged();
        }}
      />

      <Dialog
        open={scheduling !== null}
        onClose={() => setScheduling(null)}
        title={scheduling ? `Approve ${whereOf(scheduling)}: the wave` : ""}
        closeLabel="Close"
        wide
      >
        {scheduling && (
          <>
            <p className="pf-muted mb-5">
              {scheduling.by.name} ({scheduling.group.name}) would like the wave to start on{" "}
              {scheduling.startDate ? longDate(scheduling.startDate, "en") : monthYear(`${scheduling.month}-01`, "en")}.
              Fieldwork starts then, and the other dates follow; change any of them. The prices are the ones the client
              was shown. The wave is published, so the client can book it.
            </p>
            <WaveForm
              request={scheduling}
              defaults={defaults}
              today={today}
              onClose={() => setScheduling(null)}
              onSaved={(message) => {
                setScheduling(null);
                toast(message);
                onChanged();
              }}
            />
          </>
        )}
      </Dialog>
    </section>
  );
}

export default function Requests({ toast, refreshCounts }: AdminView) {
  const state = useLoad<AdminRequests>("GET /admin/requests");
  const [deleting, setDeleting] = useState<AdminRequest | null>(null);

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  const { requests, groups } = state.data;
  const pending = requests.filter((request) => request.status === "pending");
  const decided = requests.filter((request) => request.status !== "pending");
  const done = () => {
    void state.reload();
    refreshCounts();
  };

  return (
    <>
      <Head
        title="Access requests"
        lede="People who asked for access through the registration page. Approving creates their account in a client group and emails them a link to choose their password."
      />

      {pending.length ? (
        <div className="pf-stack">
          {pending.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              groups={groups}
              onDone={done}
              onDelete={() => setDeleting(request)}
              toast={toast}
            />
          ))}
        </div>
      ) : (
        <p className="pf-empty">No requests are waiting.</p>
      )}

      {decided.length > 0 && (
        <section className="pf-section pf-card">
          <h2 className="pf-h2 mb-4">Decided</h2>
          <div className="pf-table-wrap">
            <table className="pf-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Email</th>
                  <th>Decision</th>
                  <th>By</th>
                  <th>When</th>
                  <th>
                    <span className="sr-only">Delete</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {decided.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <strong>
                        {request.firstName} {request.lastName}
                      </strong>
                    </td>
                    <td>{request.company}</td>
                    <td>{request.email}</td>
                    <td>
                      <span className="pf-chip" data-tone={request.status === "approved" ? "good" : "bad"}>
                        {request.status === "approved" ? "Approved" : "Declined"}
                      </span>
                      {request.note && <span className="pf-small pf-muted block mt-1">{request.note}</span>}
                    </td>
                    <td>{request.decidedBy ?? ""}</td>
                    <td className="pf-nowrap">{request.decidedAt ? moment(request.decidedAt) : ""}</td>
                    <td className="text-right">
                      <button type="button" className="pf-text-btn pf-text-danger" onClick={() => setDeleting(request)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <WaveRequests
        requests={state.data.waveRequests}
        today={state.data.today}
        defaults={state.data.defaults}
        onChanged={done}
        toast={toast}
      />

      <ConfirmDelete
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Delete the request from ${deleting ? `${deleting.firstName} ${deleting.lastName}` : ""}?`}
        confirm="Delete request"
        onConfirm={async () => {
          if (!deleting) return;
          await api("POST /admin/requests/delete", { id: deleting.id });
          setDeleting(null);
          toast("The request is deleted.");
          done();
        }}
      >
        <p className="pf-muted">
          {deleting?.status === "pending"
            ? `It goes without an answer: ${deleting.firstName} is not emailed.`
            : deleting?.status === "approved"
              ? `It goes from this list. ${deleting.firstName}'s account stays: delete it on the Clients page if it is a test.`
              : "It goes from this list."}
        </p>
      </ConfirmDelete>
    </>
  );
}
