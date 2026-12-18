"use client";

import { useId, useState } from "react";
import { fill } from "@/i18n/fill";
import { api, ApiProblem, fieldText, problemText } from "@/platform/client/api";
import { monthStart } from "@/platform/core/dates";
import type { WaveRequest } from "@/platform/core/types";
import { longDate, monthYear } from "@/platform/format";
import { Alert, ArrowRight } from "../Icons";
import { Plus } from "../platform/icons";
import { Dialog, SelectField, Submit, TextArea } from "../platform/ui";
import type { ViewProps } from "./copy";

/* ------------------------------------------------------------------ */
/* "Request a wave" (Ray, December 2026): the market a client needs    */
/* has no wave scheduled, so they ask for one. Shown at the top of     */
/* "Book a wave", with the team's earlier requests; ?request=1 (the    */
/* homepage's link, the weekly email's button) opens the form at once. */
/* ------------------------------------------------------------------ */

/** The market is not in the list: the note names it (as in core/waveRequests.ts). */
const OTHER = "other";

/** This month and the next twelve, as "2027-03" (as in core/waveRequests.ts). */
const monthsFrom = (today: string) => Array.from({ length: 13 }, (_, index) => monthStart(today, index).slice(0, 7));

type Props = Pick<ViewProps, "t" | "locale" | "names" | "toast"> & {
  today: string;
  requests: WaveRequest[];
  /** open the form straight away */
  startOpen: boolean;
  onSent: (requests: WaveRequest[]) => void;
};

function RequestForm({ t, locale, names, today, onDone }: Omit<Props, "requests" | "startOpen" | "toast" | "onSent"> & {
  onDone: (requests: WaveRequest[]) => void;
}) {
  const id = useId();
  const copy = t.portal.request;
  const months = monthsFrom(today);
  const [market, setMarket] = useState("");
  const [month, setMonth] = useState(months[0]);
  const [note, setNote] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);

  const collator = new Intl.Collator(locale);
  const markets = Object.keys(names).sort((a, b) => collator.compare(names[a], names[b]));
  const other = market === OTHER;
  const marketProblem = !market ? "required" : null;
  const noteProblem = other && note.trim().length < 2 ? (note.trim() ? "tooShort" : "required") : null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    setFailure(null);
    if (marketProblem || noteProblem) {
      document.getElementById(`${id}-${marketProblem ? "market" : "note"}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const result = await api<{ waveRequests: WaveRequest[] }>("POST /portal/wave-requests", {
        market,
        month,
        note: note.trim(),
      });
      onDone(result.waveRequests);
    } catch (error) {
      if (error instanceof ApiProblem) setFields(error.fields);
      setFailure(problemText(t.errors, error));
      setBusy(false);
    }
  };

  const error = (local: string | null, key: string) =>
    attempted && local ? t.errors.field[local as "required"] : fieldText(t.errors, fields[key]);

  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <p className="pf-muted text-[15px] leading-[1.5]">{copy.intro}</p>
      <div className="pf-form-grid" data-cols="2">
        <SelectField
          id={`${id}-market`}
          label={copy.market}
          value={market}
          onChange={(event) => setMarket(event.target.value)}
          error={error(marketProblem, "market")}
        >
          <option value="" disabled>
            {copy.chooseMarket}
          </option>
          {markets.map((code) => (
            <option key={code} value={code}>
              {names[code]}
            </option>
          ))}
          <option value={OTHER}>{copy.other}</option>
        </SelectField>
        <SelectField
          id={`${id}-month`}
          label={copy.month}
          value={month}
          onChange={(event) => setMonth(event.target.value)}
          error={error(null, "month")}
        >
          {months.map((key) => (
            <option key={key} value={key}>
              {monthYear(`${key}-01`, locale)}
            </option>
          ))}
        </SelectField>
      </div>
      <TextArea
        id={`${id}-note`}
        label={other ? copy.noteOther : copy.note}
        optional={other ? undefined : t.common.optional}
        hint={other ? undefined : copy.noteHint}
        rows={3}
        maxLength={600}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        error={error(noteProblem, "note")}
      />
      {failure && (
        <p role="alert" className="field-error">
          <Alert size={16} strokeWidth={2.2} />
          <span>{failure}</span>
        </p>
      )}
      <div className="pf-dialog-actions mt-0">
        <Submit busy={busy} className="btn btn-sun pf-btn">
          {copy.submit}
        </Submit>
      </div>
    </form>
  );
}

export default function RequestWave({ t, locale, names, toast, today, requests, startOpen, onSent }: Props) {
  const id = useId();
  const copy = t.portal.request;
  const [open, setOpen] = useState(startOpen);

  return (
    <section className="pf-request" aria-labelledby={`${id}-title`}>
      <div className="pf-request-main">
        <span className="pf-request-icon" aria-hidden>
          <Plus size={20} />
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="pf-request-title">
            {copy.title}
          </h2>
          <p className="pf-request-body">{copy.body}</p>
        </div>
        <button type="button" className="btn btn-ink pf-btn-sm pf-request-go" onClick={() => setOpen(true)}>
          {copy.button}
          <ArrowRight size={15} />
        </button>
      </div>

      {requests.length > 0 && (
        <div className="pf-request-list">
          <p className="pf-label">{copy.yours}</p>
          <ul>
            {requests.map((request) => (
              <li key={request.id}>
                <span className="pf-request-what">
                  {fill(copy.line, {
                    market:
                      request.market === OTHER ? copy.other : (names[request.market] ?? request.market.toUpperCase()),
                    month: monthYear(`${request.month}-01`, locale),
                  })}
                </span>
                <span className="pf-chip" data-tone={request.status === "new" ? "sun" : "soft"}>
                  {request.status === "new" ? copy.waiting : copy.done}
                </span>
                <span className="pf-small pf-muted">
                  {fill(copy.by, { name: request.by.name, date: longDate(request.createdAt.slice(0, 10), locale) })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} title={copy.title} closeLabel={t.common.close}>
        <RequestForm
          t={t}
          locale={locale}
          names={names}
          today={today}
          onDone={(next) => {
            setOpen(false);
            onSent(next);
            toast(copy.sent);
          }}
        />
      </Dialog>
    </section>
  );
}
