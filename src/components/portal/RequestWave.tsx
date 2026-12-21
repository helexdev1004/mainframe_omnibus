"use client";

import { useId, useState } from "react";
import { fill } from "@/i18n/fill";
import { api, ApiProblem, fieldText, problemText } from "@/platform/client/api";
import type { PortalOverview, WaveRequest } from "@/platform/core/types";
import { longDate, money, monthYear } from "@/platform/format";
import Flag from "../Flag";
import { Alert, ArrowRight, Globe } from "../Icons";
import { Plus } from "../platform/icons";
import { Dialog, SelectField, Submit, TextArea } from "../platform/ui";
import Field from "../Field";
import type { ViewProps } from "./copy";

/* ------------------------------------------------------------------ */
/* "Request a wave" (Ray, December 2026): the market a client needs    */
/* has no wave scheduled, so they ask for one, from a start date of    */
/* their choice, at the standard price the form shows. The request     */
/* waits for the team's approval, on "Book a wave" and the dashboard.  */
/* ?request=1 (the homepage's link, the weekly email's button) opens   */
/* the form at once. While it waits, the one who asked can withdraw    */
/* it; once answered, the team's message shows with it.                */
/* ------------------------------------------------------------------ */

/** The market is not in the list: the note names it (as in core/waveRequests.ts). */
const OTHER = "other";

type Terms = PortalOverview["requestTerms"];

type Props = Pick<ViewProps, "t" | "locale" | "names" | "toast" | "route"> & {
  terms: Terms;
  requests: WaveRequest[];
  /** who is logged in: they can withdraw the requests they made */
  userId: string;
  /** open the form straight away */
  startOpen: boolean;
  /** the team's requests after one was sent or withdrawn */
  onSent: (requests: WaveRequest[]) => void;
};

/** "Spain, from 21 January 2027" ("Spain, March 2027" for a request made before start dates). */
export function requestName(request: WaveRequest, names: Record<string, string>, locale: string, t: ViewProps["t"]) {
  const copy = t.portal.request;
  const market = request.market === OTHER ? copy.other : (names[request.market] ?? request.market.toUpperCase());
  return request.startDate
    ? fill(copy.lineFrom, { market, date: longDate(request.startDate, locale) })
    : fill(copy.line, { market, month: monthYear(`${request.month}-01`, locale) });
}

/** Where a request stands: waiting for approval, approved, not scheduled, withdrawn (or, before outcomes, answered). */
export function RequestStatus({ request, t }: { request: WaveRequest; t: ViewProps["t"] }) {
  const copy = t.portal.request;
  const [label, tone] =
    request.status === "new"
      ? [copy.waiting, "sun"]
      : request.outcome === "approved"
        ? [copy.approved, "good"]
        : request.outcome === "declined"
          ? [copy.declined, "soft"]
          : request.outcome === "withdrawn"
            ? [copy.withdrawn, "soft"]
            : [copy.done, "soft"];
  return (
    <span className="pf-chip" data-tone={tone}>
      {request.status === "new" && <span className="pf-dot" />}
      {label}
    </span>
  );
}

/** The standard price in the chosen market, as the form shows it. */
function PriceBox({ terms, market, names, locale, t }: Pick<Props, "terms" | "names" | "locale" | "t"> & { market: string }) {
  const copy = t.portal.request;
  const base = terms.marketPrices[market] ?? terms.basePriceCents;
  return (
    <div className="pf-request-price" aria-live="polite">
      <p className="pf-label">
        {copy.price}
        {market && market !== OTHER && names[market] ? ` · ${names[market]}` : ""}
      </p>
      <dl>
        <div>
          <dt>{fill(t.portal.wave.base, { count: String(terms.includedQuestions) })}</dt>
          <dd>{money(base, locale)}</dd>
        </div>
        <div>
          <dt>{t.portal.wave.extra}</dt>
          <dd>{money(terms.extraPriceCents, locale)}</dd>
        </div>
      </dl>
      <p className="pf-small pf-muted">{copy.priceNote}</p>
    </div>
  );
}

function RequestForm({
  t,
  locale,
  names,
  terms,
  onDone,
}: Pick<Props, "t" | "locale" | "names" | "terms"> & { onDone: (requests: WaveRequest[]) => void }) {
  const id = useId();
  const copy = t.portal.request;
  const [market, setMarket] = useState("");
  const [start, setStart] = useState("");
  const [note, setNote] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);

  const collator = new Intl.Collator(locale);
  const markets = Object.keys(names).sort((a, b) => collator.compare(names[a], names[b]));
  const other = market === OTHER;
  const marketProblem = !market ? "required" : null;
  const startProblem = !start
    ? "required"
    : !/^\d{4}-\d{2}-\d{2}$/.test(start)
      ? "date"
      : start < terms.earliest
        ? "tooEarly"
        : start > terms.latest
          ? "tooLate"
          : null;
  const noteProblem = other && note.trim().length < 2 ? (note.trim() ? "tooShort" : "required") : null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    setFailure(null);
    const first = marketProblem ? "market" : startProblem ? "start" : noteProblem ? "note" : null;
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const result = await api<{ waveRequests: WaveRequest[] }>("POST /portal/wave-requests", {
        market,
        startDate: start,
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
    attempted && local ? fieldText(t.errors, local) : fieldText(t.errors, fields[key]);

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
        <Field
          id={`${id}-start`}
          name="startDate"
          type="date"
          label={copy.startDate}
          min={terms.earliest}
          max={terms.latest}
          value={start}
          onChange={(event) => setStart(event.target.value)}
          error={error(startProblem, "startDate")}
          hint={fill(copy.startHint, { date: longDate(terms.earliest, locale) })}
        />
      </div>
      <PriceBox terms={terms} market={market} names={names} locale={locale} t={t} />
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

type WithdrawProps = Pick<ViewProps, "names" | "locale" | "t" | "toast"> & {
  request: WaveRequest;
  onDone: (requests: WaveRequest[]) => void;
};

/**
 * "Withdraw": a request still waiting, for the one who made it. It asks
 * first; the team then sees the request withdrawn.
 */
function Withdraw({ request, names, locale, t, toast, onDone }: WithdrawProps) {
  const copy = t.portal.request;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setFailure(null);
    try {
      const result = await api<{ waveRequests: WaveRequest[] }>("POST /portal/wave-requests/withdraw", { id: request.id });
      setOpen(false);
      onDone(result.waveRequests);
      toast(copy.withdrawnToast);
    } catch (error) {
      setFailure(problemText(t.errors, error));
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className="pf-text-btn pf-text-danger" onClick={() => setOpen(true)}>
        {copy.withdraw}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={copy.withdrawTitle} closeLabel={t.common.close}>
        <p className="pf-muted">
          <strong className="text-[#141414]">{requestName(request, names, locale, t)}</strong>
          <br />
          {copy.withdrawBody}
        </p>
        {failure && (
          <p role="alert" className="field-error mt-4">
            <Alert size={16} strokeWidth={2.2} />
            <span>{failure}</span>
          </p>
        )}
        <div className="pf-dialog-actions">
          <button type="button" className="btn pf-btn-danger pf-btn" disabled={busy} onClick={confirm}>
            {busy && <span className="pf-spinner" />}
            {copy.withdrawConfirm}
          </button>
          <button type="button" className="btn pf-btn-plain pf-btn" onClick={() => setOpen(false)}>
            {copy.keep}
          </button>
        </div>
      </Dialog>
    </>
  );
}

/** The team's message with its answer to a request. */
function Answer({ request, t }: { request: WaveRequest; t: ViewProps["t"] }) {
  if (!request.answer) return null;
  return (
    <div className="pf-request-answer">
      <p className="pf-label">{t.portal.request.reply}</p>
      <p className="pf-small whitespace-pre-line">{request.answer}</p>
    </div>
  );
}

/**
 * The team's requests as cards, on the dashboard: where each stands, its
 * price, the team's answer, and the wave once approved.
 */
export function RequestCards({
  requests,
  names,
  locale,
  t,
  route,
  toast,
  userId,
  onChange,
}: Pick<ViewProps, "names" | "locale" | "t" | "route" | "toast"> & {
  requests: WaveRequest[];
  userId: string;
  onChange: (requests: WaveRequest[]) => void;
}) {
  const copy = t.portal.request;
  const [before, after = ""] = copy.start.split("{date}");
  return (
    <div className="pf-grid pf-grid-2">
      {requests.map((request) => {
        const other = request.market === OTHER;
        const canWithdraw = request.status === "new" && request.by.id === userId;
        return (
          <article key={request.id} className="pf-card pf-request-card flex flex-col gap-3">
            <div className="flex flex-wrap items-start gap-x-3.5 gap-y-2">
              <span className="wave-coin" aria-hidden={other || undefined}>
                {other ? <Globe size={22} /> : <Flag code={request.market} size={40} />}
              </span>
              <div className="min-w-[8rem] flex-1">
                <h3 className="pf-wave-name">{other ? copy.other : (names[request.market] ?? request.market)}</h3>
                <p className="pf-wave-sub">
                  {request.startDate ? (
                    // the date stays on one line: "Requested start: / 29 December 2026"
                    <>
                      {before}
                      <span className="whitespace-nowrap">{longDate(request.startDate, locale)}</span>
                      {after}
                    </>
                  ) : (
                    monthYear(`${request.month}-01`, locale)
                  )}
                </p>
              </div>
              <span className="ml-auto">
                <RequestStatus request={request} t={t} />
              </span>
            </div>
            {other && request.note && <p className="pf-small whitespace-pre-line">{request.note}</p>}
            {request.quote && request.outcome !== "withdrawn" && (
              <p className="pf-small font-semibold">
                {fill(copy.quote, {
                  price: money(request.quote.basePriceCents, locale),
                  count: String(request.quote.includedQuestions),
                  extra: money(request.quote.extraPriceCents, locale),
                })}
              </p>
            )}
            <Answer request={request} t={t} />
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
              <p className="pf-small pf-muted">
                {fill(copy.by, { name: request.by.name, date: longDate(request.createdAt.slice(0, 10), locale) })}
              </p>
              {request.outcome === "approved" && request.wave && (
                <a {...route.link({ view: "wave", id: request.wave.id })} className="btn btn-sun pf-btn-sm ml-auto">
                  {t.portal.card.book}
                  <ArrowRight size={15} />
                </a>
              )}
              {canWithdraw && (
                <span className="ml-auto">
                  <Withdraw request={request} names={names} locale={locale} t={t} toast={toast} onDone={onChange} />
                </span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function RequestWave({ t, locale, names, toast, route, terms, requests, userId, startOpen, onSent }: Props) {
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
                <span className="pf-request-what">{requestName(request, names, locale, t)}</span>
                <RequestStatus request={request} t={t} />
                <span className="pf-small pf-muted">
                  {fill(copy.by, { name: request.by.name, date: longDate(request.createdAt.slice(0, 10), locale) })}
                </span>
                {request.outcome === "approved" && request.wave && (
                  <a {...route.link({ view: "wave", id: request.wave.id })} className="pf-link pf-small">
                    {t.portal.card.book}
                    <ArrowRight size={13} />
                  </a>
                )}
                {request.status === "new" && request.by.id === userId && (
                  <Withdraw request={request} names={names} locale={locale} t={t} toast={toast} onDone={onSent} />
                )}
                {request.answer && (
                  <span className="pf-small basis-full whitespace-pre-line">
                    <strong>{copy.reply}</strong>
                    {"\n"}
                    {request.answer}
                  </span>
                )}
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
          terms={terms}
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
