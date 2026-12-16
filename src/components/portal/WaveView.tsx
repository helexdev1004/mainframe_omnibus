"use client";

import { useId, useRef, useState } from "react";
import { fill } from "@/i18n/fill";
import { api, ApiProblem, fieldText, problemText } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import { allFree, breakdown, totalFor } from "@/platform/core/pricing";
import type { Activity, Booking, PortalWave, Question, Wave } from "@/platform/core/types";
import { dateTime, longDate, money, monthYear, number } from "@/platform/format";
import Flag from "../Flag";
import { Alert, ArrowRight, Check } from "../Icons";
import { downloadIcs } from "@/platform/ics";
import { Calendar, Plus } from "../platform/icons";
import {
  Dialog,
  LoadProblem,
  Loading,
  Note,
  PhaseChip,
  Submit,
  TextArea,
  TypeChip,
} from "../platform/ui";
import { waveLanguage, WaveTimeline } from "../platform/wave";
import type { ViewProps } from "./copy";
import { Deadline } from "./Overview";

/* ------------------------------------------------------------------ */
/* One wave, as a client sees it: its dates, price and language; and   */
/* either the form that books it, or the team's booking – every        */
/* question, who added it and what it costs – with room to add more    */
/* until the questions are due.                                        */
/* ------------------------------------------------------------------ */

type T = ViewProps["t"];
type Draft = { text: string; answers: string; textEn: string };
type Terms = Pick<Wave, "basePriceCents" | "includedQuestions" | "extraPriceCents">;

const EMPTY: Draft = { text: "", answers: "", textEn: "" };

// The old kind of free wave costs nothing at all; a free wave today has free
// first questions (a base price of 0) and pays for the ones after them.
const isFree = (terms: Terms) => allFree(terms);
const freeBase = (terms: Terms) => terms.basePriceCents === 0;

/** What is wrong with a question's wording, if anything. The platform checks again. */
function wordingProblem(draft: Draft): "required" | "tooShort" | null {
  const text = draft.text.trim();
  if (!text) return "required";
  return text.length < 5 ? "tooShort" : null;
}

/** Text typed in the wave's language is marked as such, so spell-checking uses it. */
const typingLanguage = (wave: Wave) => (wave.languages.length === 1 ? wave.languages[0] : undefined);

function Failure({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="field-error mt-4">
      <Alert size={16} strokeWidth={2.2} />
      <span>{message}</span>
    </p>
  );
}

/* ---- the three inputs of a question ---- */
function QuestionFields({
  id,
  draft,
  onChange,
  wave,
  locale,
  t,
  errors,
}: {
  id: string;
  draft: Draft;
  onChange: (draft: Draft) => void;
  wave: Wave;
  locale: string;
  t: T;
  errors: Partial<Record<keyof Draft, string | null>>;
}) {
  const language = typingLanguage(wave);
  return (
    <div className="grid gap-4">
      <TextArea
        id={`${id}-text`}
        label={fill(t.portal.question.text, { language: waveLanguage(wave, locale) })}
        rows={3}
        maxLength={1500}
        lang={language}
        value={draft.text}
        onChange={(event) => onChange({ ...draft, text: event.target.value })}
        error={errors.text}
      />
      <TextArea
        id={`${id}-answers`}
        label={t.portal.question.answers}
        optional={t.common.optional}
        hint={t.portal.question.answersHint}
        rows={4}
        maxLength={2000}
        lang={language}
        value={draft.answers}
        onChange={(event) => onChange({ ...draft, answers: event.target.value })}
        error={errors.answers}
      />
      <TextArea
        id={`${id}-en`}
        label={t.portal.question.english}
        optional={t.common.optional}
        hint={t.portal.question.englishHint}
        rows={2}
        maxLength={1500}
        lang="en"
        value={draft.textEn}
        onChange={(event) => onChange({ ...draft, textEn: event.target.value })}
        error={errors.textEn}
      />
    </div>
  );
}

/** "I confirm that the questions are written in German." */
function LanguageConfirm({
  id,
  checked,
  onChange,
  wave,
  locale,
  t,
  error,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  wave: Wave;
  locale: string;
  t: T;
  error: string | null;
}) {
  return (
    <div>
      <label className="pf-check">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {fill(t.portal.question.languageConfirm, { language: waveLanguage(wave, locale) })}
      </label>
      {error && (
        <p id={`${id}-error`} className="field-error mt-2">
          <Alert size={16} strokeWidth={2.2} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/** The team's price for a number of questions, line by line. */
function PriceSummary({ terms, count, t, locale }: { terms: Terms; count: number; t: T; locale: string }) {
  if (isFree(terms) || (freeBase(terms) && count <= terms.includedQuestions)) {
    return <p className="text-[16px] font-bold">{t.price.free}</p>;
  }
  const sum = breakdown(terms, count);
  return (
    <>
      <dl className="pf-sum">
        <div>
          {freeBase(terms) ? (
            <>
              <dt>{fill(t.portal.wave.base, { count: String(terms.includedQuestions) })}</dt>
              <dd>{t.price.free}</dd>
            </>
          ) : (
            <>
              <dt>{fill(t.portal.book.sumBase, { count: String(terms.includedQuestions) })}</dt>
              <dd>{money(sum.baseCents, locale)}</dd>
            </>
          )}
        </div>
        {sum.extraCount > 0 && (
          <div>
            <dt>
              {fill(t.portal.book.sumExtra, {
                count: String(sum.extraCount),
                price: money(terms.extraPriceCents, locale),
              })}
            </dt>
            <dd>{money(sum.extraCents, locale)}</dd>
          </div>
        )}
        <div className="pf-sum-total">
          <dt>{t.portal.book.sumTotal}</dt>
          <dd>{money(sum.totalCents, locale)}</dd>
        </div>
      </dl>
      <p className="pf-small pf-muted mt-2 text-right">{t.price.exVat}</p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Booking                                                             */
/* ------------------------------------------------------------------ */
function BookForm({
  wave,
  t,
  locale,
  onBooked,
  onProblem,
}: {
  wave: Wave;
  t: T;
  locale: string;
  onBooked: (data: PortalWave) => void;
  /** a failure that means the page is out of date (a colleague booked, questions closed) */
  onProblem: (error: unknown) => void;
}) {
  const id = useId();
  const next = useRef(1);
  const [drafts, setDrafts] = useState<(Draft & { key: number })[]>([{ key: 0, ...EMPTY }]);
  const [reference, setReference] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const copy = t.portal.book;
  const room = wave.maxQuestions === null || drafts.length < wave.maxQuestions;

  const change = (key: number, draft: Draft) =>
    setDrafts((list) => list.map((item) => (item.key === key ? { ...draft, key } : item)));

  const add = () => {
    const key = next.current++;
    setDrafts((list) => [...list, { key, ...EMPTY }]);
    // the new question's first field, once it is there
    window.setTimeout(() => document.getElementById(`${id}-q${key}-text`)?.focus(), 0);
  };

  const errorsFor = (index: number, draft: Draft) => {
    const problem = attempted ? wordingProblem(draft) : null;
    return {
      text: problem ? t.errors.field[problem] : fieldText(t.errors, fields[`questions.${index}.text`]),
      answers: fieldText(t.errors, fields[`questions.${index}.answers`]),
      textEn: fieldText(t.errors, fields[`questions.${index}.textEn`]),
    };
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    setFailure(null);
    const wrong = drafts.find((draft) => wordingProblem(draft));
    if (wrong) {
      document.getElementById(`${id}-q${wrong.key}-text`)?.focus();
      return;
    }
    if (!confirmed) {
      document.getElementById(`${id}-confirm`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const result = await api<PortalWave>("POST /portal/book", {
        waveId: wave.id,
        reference: reference.trim(),
        languageConfirmed: true,
        questions: drafts.map(({ text, answers, textEn }) => ({ text, answers, textEn })),
      });
      onBooked(result);
    } catch (error) {
      const code = error instanceof ApiProblem ? error.code : "";
      if (["alreadyBooked", "closed", "notFound"].includes(code)) {
        onProblem(error);
        return;
      }
      if (error instanceof ApiProblem) setFields(error.fields);
      setFailure(problemText(t.errors, error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="pf-card" noValidate onSubmit={submit} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="pf-h2">
        {copy.title}
      </h2>
      <p className="pf-muted mt-2 text-[15px] leading-[1.5]">
        {fill(copy.intro, { date: longDate(wave.questionsDue, locale) })}
      </p>

      <div className="mt-6 grid gap-4">
        {drafts.map((draft, index) => (
          <div key={draft.key} className="pf-draft">
            <div className="pf-draft-head">
              <span>{fill(t.portal.question.n, { n: String(index + 1) })}</span>
              {drafts.length > 1 && (
                <button
                  type="button"
                  className="pf-text-btn"
                  data-tone="bad"
                  onClick={() => setDrafts((list) => list.filter((item) => item.key !== draft.key))}
                >
                  {fill(copy.removeDraft, { n: String(index + 1) })}
                </button>
              )}
            </div>
            <QuestionFields
              id={`${id}-q${draft.key}`}
              draft={draft}
              onChange={(value) => change(draft.key, value)}
              wave={wave}
              locale={locale}
              t={t}
              errors={errorsFor(index, draft)}
            />
          </div>
        ))}
      </div>

      {room && (
        <button type="button" onClick={add} className="btn pf-btn-plain pf-btn mt-4">
          <Plus size={17} />
          {copy.addAnother}
        </button>
      )}

      <div className="mt-6 grid gap-5">
        <div className="max-w-[360px]">
          <div className="field">
            <label htmlFor={`${id}-reference`} className="field-label">
              {copy.reference}
              <span className="field-optional"> · {t.common.optional}</span>
            </label>
            <input
              id={`${id}-reference`}
              className="field-input"
              maxLength={80}
              autoComplete="off"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
            />
          </div>
        </div>

        <LanguageConfirm
          id={`${id}-confirm`}
          checked={confirmed}
          onChange={setConfirmed}
          wave={wave}
          locale={locale}
          t={t}
          error={attempted && !confirmed ? t.errors.field.confirm : null}
        />
      </div>

      <div className="mt-7 rounded-[18px] bg-cream p-5">
        <p className="pf-label mb-3">{copy.summary}</p>
        <PriceSummary terms={wave} count={drafts.length} t={t} locale={locale} />
      </div>
      {totalFor(wave, drafts.length) > 0 && <p className="pf-small pf-muted mt-4">{copy.agree}</p>}

      <Failure message={failure} />
      <Submit busy={busy} className="btn btn-sun pf-btn mt-5 w-full sm:w-auto">
        {!busy && <Check size={18} strokeWidth={2.6} />}
        {copy.confirm}
      </Submit>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* The team's booking                                                  */
/* ------------------------------------------------------------------ */
function QuestionItem({
  question,
  booking,
  wave,
  t,
  locale,
  editable,
  removable,
  onSaved,
  onRemove,
  onProblem,
}: {
  question: Question;
  booking: Booking;
  wave: Wave;
  t: T;
  locale: string;
  /** its author can change it while questions are open */
  editable: boolean;
  /** …and remove it, unless it is the booking's only question */
  removable: boolean;
  onSaved: (data: PortalWave) => void;
  onRemove: () => void;
  onProblem: (error: unknown) => void;
}) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const copy = t.portal.question;

  const answers = question.answers
    .split("\n")
    .map((answer) => answer.trim())
    .filter(Boolean);
  const price =
    isFree(booking) || (freeBase(booking) && question.position <= booking.includedQuestions)
      ? copy.free
      : question.position <= booking.includedQuestions
        ? copy.included
        : fill(copy.plus, { price: money(booking.extraPriceCents, locale) });

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (wordingProblem(draft)) {
      document.getElementById(`${id}-text`)?.focus();
      return;
    }
    setBusy(true);
    setFailure(null);
    try {
      const result = await api<PortalWave>("POST /portal/questions/update", { id: question.id, ...draft });
      setEditing(false);
      onSaved(result);
    } catch (error) {
      if (error instanceof ApiProblem && ["closed", "notFound"].includes(error.code)) onProblem(error);
      else setFailure(problemText(t.errors, error));
    } finally {
      setBusy(false);
    }
  };

  const problem = attempted ? wordingProblem(draft) : null;

  return (
    <li className="pf-question">
      <span className="pf-question-number">{question.position}</span>
      {editing ? (
        <form noValidate onSubmit={save} className="min-w-0">
          <QuestionFields
            id={id}
            draft={draft}
            onChange={setDraft}
            wave={wave}
            locale={locale}
            t={t}
            errors={{ text: problem ? t.errors.field[problem] : null }}
          />
          <Failure message={failure} />
          <div className="mt-4 flex flex-wrap gap-3">
            <Submit busy={busy} className="btn btn-ink pf-btn-sm">
              {copy.save}
            </Submit>
            <button type="button" className="btn pf-btn-plain pf-btn-sm" onClick={() => setEditing(false)}>
              {t.common.cancel}
            </button>
          </div>
        </form>
      ) : (
        <div className="min-w-0">
          <p className="pf-question-text" lang={typingLanguage(wave)}>
            {question.text}
          </p>
          {answers.length ? (
            <ul className="pf-answers" lang={typingLanguage(wave)}>
              {answers.map((answer, index) => (
                <li key={index}>{answer}</li>
              ))}
            </ul>
          ) : (
            <p className="pf-small pf-muted mt-2">{copy.openEnded}</p>
          )}
          {question.textEn && (
            <p className="pf-question-en" lang="en">
              {question.textEn}
            </p>
          )}
          <div className="pf-question-meta">
            <span>
              {fill(copy.by, { name: question.by.name, date: longDate(question.createdAt, locale) })}
              {question.updatedAt && ` · ${fill(copy.edited, { date: longDate(question.updatedAt, locale) })}`}
            </span>
            <span className="pf-chip" data-tone={question.position > booking.includedQuestions && !isFree(booking) ? "sun" : "soft"}>
              {price}
            </span>
            {editable && (
              <span className="pf-question-actions">
                <button
                  type="button"
                  className="pf-text-btn"
                  onClick={() => {
                    setDraft({ text: question.text, answers: question.answers, textEn: question.textEn });
                    setAttempted(false);
                    setFailure(null);
                    setEditing(true);
                  }}
                >
                  {copy.edit}
                </button>
                {removable && (
                  <button type="button" className="pf-text-btn" data-tone="bad" onClick={onRemove}>
                    {copy.remove}
                  </button>
                )}
              </span>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/** Adding a question to the team's booking. */
function AddQuestion({
  wave,
  count,
  booking,
  t,
  locale,
  onAdded,
  onClose,
  onProblem,
}: {
  wave: Wave;
  /** questions the team already has */
  count: number;
  booking: Booking;
  t: T;
  locale: string;
  onAdded: (data: PortalWave) => void;
  onClose: () => void;
  onProblem: (error: unknown) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [confirmed, setConfirmed] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const copy = t.portal.booked;

  // what this question will cost the team: the base price is never charged twice
  const cost =
    isFree(booking) || (freeBase(booking) && count + 1 <= booking.includedQuestions)
      ? copy.addFree
      : count + 1 <= booking.includedQuestions
        ? copy.addIncluded
        : fill(copy.addCost, { price: money(booking.extraPriceCents, locale) });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    setFailure(null);
    if (wordingProblem(draft)) {
      document.getElementById(`${id}-text`)?.focus();
      return;
    }
    if (!confirmed) {
      document.getElementById(`${id}-confirm`)?.focus();
      return;
    }
    setBusy(true);
    try {
      onAdded(
        await api<PortalWave>("POST /portal/questions/add", {
          waveId: wave.id,
          languageConfirmed: true,
          ...draft,
        }),
      );
    } catch (error) {
      if (error instanceof ApiProblem && ["closed", "notBooked", "maxQuestions", "notFound"].includes(error.code)) {
        onProblem(error);
        return;
      }
      setFailure(problemText(t.errors, error));
    } finally {
      setBusy(false);
    }
  };

  const problem = attempted ? wordingProblem(draft) : null;

  return (
    <form className="pf-draft mt-5" noValidate onSubmit={submit} aria-labelledby={`${id}-title`}>
      <div className="pf-draft-head">
        <span id={`${id}-title`}>{fill(t.portal.question.n, { n: String(count + 1) })}</span>
      </div>
      <QuestionFields
        id={id}
        draft={draft}
        onChange={setDraft}
        wave={wave}
        locale={locale}
        t={t}
        errors={{ text: problem ? t.errors.field[problem] : null }}
      />
      <div className="mt-5">
        <LanguageConfirm
          id={`${id}-confirm`}
          checked={confirmed}
          onChange={setConfirmed}
          wave={wave}
          locale={locale}
          t={t}
          error={attempted && !confirmed ? t.errors.field.confirm : null}
        />
      </div>
      <div className="pf-note mt-5" data-tone="plain">
        <span aria-hidden className="pf-dot mt-[7px]" />
        <p>{cost}</p>
      </div>
      <Failure message={failure} />
      <div className="mt-5 flex flex-wrap gap-3">
        <Submit busy={busy} className="btn btn-sun pf-btn">
          {!busy && <Plus size={17} />}
          {copy.addSubmit}
        </Submit>
        <button type="button" className="btn pf-btn-plain pf-btn" onClick={onClose}>
          {t.common.cancel}
        </button>
      </div>
    </form>
  );
}

function BookedPanel({
  data,
  booking,
  t,
  locale,
  onChange,
  onProblem,
  toast,
}: {
  data: PortalWave;
  booking: Booking;
  t: T;
  locale: string;
  onChange: (data: PortalWave) => void;
  onProblem: (error: unknown) => void;
  toast: (message: string) => void;
}) {
  const { wave } = data;
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Question | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState(false);
  const copy = t.portal.booked;
  const open = wave.phase === "open";
  const count = booking.questions.length;
  const full = wave.maxQuestions !== null && count >= wave.maxQuestions;

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      onChange(await api<PortalWave>("POST /portal/questions/delete", { id: removing.id }));
      toast(t.portal.done.removed);
    } catch (error) {
      onProblem(error);
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  };

  const cancel = async () => {
    setBusy(true);
    try {
      onChange(await api<PortalWave>("POST /portal/booking/cancel", { waveId: wave.id }));
      toast(t.portal.done.cancelled);
    } catch (error) {
      onProblem(error);
    } finally {
      setBusy(false);
      setCancelling(false);
    }
  };

  return (
    <section className="pf-card" aria-labelledby="pf-questions">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="pf-questions" className="pf-h2">
            {copy.title}
          </h2>
          <p className="pf-small pf-muted mt-1">
            {fill(copy.status, { name: booking.by.name, date: longDate(booking.createdAt, locale) })}
            {booking.reference && ` · ${fill(copy.reference, { reference: booking.reference })}`}
          </p>
        </div>
        <span className="pf-chip" data-tone="sun">
          <Check size={13} strokeWidth={3} />
          {t.portal.card.booked}
        </span>
      </div>

      <ol className="mt-5">
        {booking.questions.map((question) => (
          <QuestionItem
            key={question.id}
            question={question}
            booking={booking}
            wave={wave}
            t={t}
            locale={locale}
            editable={open && question.mine}
            removable={count > 1}
            onSaved={(result) => {
              onChange(result);
              toast(t.portal.done.updated);
            }}
            onRemove={() => setRemoving(question)}
            onProblem={onProblem}
          />
        ))}
      </ol>

      <div className="mt-4 rounded-[18px] bg-cream p-5">
        <p className="pf-label mb-3">{t.portal.book.summary}</p>
        <PriceSummary terms={booking} count={count} t={t} locale={locale} />
      </div>

      {open ? (
        full ? (
          <Note className="mt-5">{fill(copy.full, { count: String(wave.maxQuestions) })}</Note>
        ) : adding ? (
          <AddQuestion
            wave={wave}
            count={count}
            booking={booking}
            t={t}
            locale={locale}
            onAdded={(result) => {
              setAdding(false);
              onChange(result);
              toast(t.portal.done.added);
            }}
            onClose={() => setAdding(false)}
            onProblem={onProblem}
          />
        ) : (
          <button type="button" className="btn btn-sun pf-btn mt-5" onClick={() => setAdding(true)}>
            <Plus size={17} />
            {copy.add}
          </button>
        )
      ) : (
        <Note className="mt-5">{fill(copy.closed, { date: longDate(wave.questionsDue, locale) })}</Note>
      )}

      {open && (
        <>
          <hr className="pf-rule" />
          {booking.mine ? (
            <button type="button" className="btn pf-btn-danger pf-btn-sm" onClick={() => setCancelling(true)}>
              {copy.cancel}
            </button>
          ) : (
            <p className="pf-small pf-muted">{fill(copy.cancelBy, { name: booking.by.name })}</p>
          )}
        </>
      )}

      <Dialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={t.portal.question.removeTitle}
        closeLabel={t.common.close}
      >
        <p className="pf-muted">{t.portal.question.removeBody}</p>
        <div className="pf-dialog-actions">
          <button type="button" className="btn pf-btn-danger pf-btn" disabled={busy} onClick={remove}>
            {busy && <span className="pf-spinner" />}
            {t.portal.question.remove}
          </button>
          <button type="button" className="btn pf-btn-plain pf-btn" onClick={() => setRemoving(null)}>
            {t.common.cancel}
          </button>
        </div>
      </Dialog>

      <Dialog
        open={cancelling}
        onClose={() => setCancelling(false)}
        title={copy.cancelTitle}
        closeLabel={t.common.close}
      >
        <p className="pf-muted">{copy.cancelBody}</p>
        <div className="pf-dialog-actions">
          <button type="button" className="btn pf-btn-danger pf-btn" disabled={busy} onClick={cancel}>
            {busy && <span className="pf-spinner" />}
            {copy.cancelConfirm}
          </button>
          <button type="button" className="btn pf-btn-plain pf-btn" onClick={() => setCancelling(false)}>
            {copy.keep}
          </button>
        </div>
      </Dialog>
    </section>
  );
}

function ActivityLog({ items, t, locale }: { items: Activity[]; t: T; locale: string }) {
  const copy = t.portal.activity;
  const line = (item: Activity) => {
    const values = { name: item.actor, n: String(item.detail.position ?? "") };
    switch (item.kind) {
      case "booking.created":
        return fill(copy.booked, values);
      case "booking.cancelled":
        return fill(copy.cancelled, values);
      case "question.added":
        return fill(copy.added, values);
      case "question.updated":
        return fill(copy.updated, values);
      case "question.removed":
        return fill(copy.removed, values);
    }
  };
  return (
    <section className="pf-card" aria-labelledby="pf-activity">
      <h2 id="pf-activity" className="pf-label">
        {copy.title}
      </h2>
      <ol className="pf-activity mt-4">
        {items.map((item) => (
          <li key={item.id}>
            <span>
              {line(item)}
              <time dateTime={item.at}>{dateTime(item.at, locale)}</time>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */
export default function WaveView({ id, locale, t, names, route, toast }: ViewProps & { id: string }) {
  const state = useLoad<PortalWave>("GET /portal/wave", { id });
  const [notice, setNotice] = useState<string | null>(null);

  const back = (
    <a {...route.link({ view: "waves" })} className="pf-back">
      <ArrowRight size={16} />
      {t.portal.wave.back}
    </a>
  );

  if (!state.data) {
    return (
      <>
        {back}
        {state.error ? (
          <LoadProblem
            message={problemText(t.errors, state.error)}
            retry={t.common.retry}
            onRetry={state.reload}
          />
        ) : (
          <Loading label={t.common.loading} />
        )}
      </>
    );
  }

  const data = state.data;
  const { wave, booking, activity, today } = data;
  const name = names[wave.market] ?? wave.market;
  const language = waveLanguage(wave, locale);
  const free = isFree(wave);

  const change = (result: PortalWave) => {
    setNotice(null);
    state.setData(result);
  };
  // the page was out of date: say why, and show what is true now
  const problem = (error: unknown) => {
    setNotice(problemText(t.errors, error));
    void state.reload();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      {back}
      <div className="pf-head">
        <div className="flex min-w-0 items-center gap-4">
          <span className="wave-coin">
            <Flag code={wave.market} size={56} />
          </span>
          <div className="min-w-0">
            <h1 className="pf-title">{name}</h1>
            <p className="pf-wave-sub mt-1.5">
              {monthYear(wave.fieldworkStart, locale)} ·{" "}
              {fill(t.portal.wave.sample, { count: number(wave.sampleSize, locale) })}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TypeChip type={wave.type} t={t.waves} />
          <PhaseChip phase={wave.phase} t={t.phases} />
          <Deadline wave={wave} today={today} t={t} />
        </div>
      </div>

      {notice && (
        <Note tone="bad" className="mb-5">
          {notice}
        </Note>
      )}

      <div className="pf-split">
        <aside className="pf-side pf-stack">
          <section className="pf-card" aria-labelledby="pf-timings">
            <h2 id="pf-timings" className="pf-label mb-4">
              {t.timings.title}
            </h2>
            <WaveTimeline wave={wave} t={t.timings} locale={locale} />
            <button
              type="button"
              className="btn pf-btn-plain pf-btn-sm mt-5"
              onClick={() =>
                downloadIcs(
                  `omnibus-${wave.market}-${wave.fieldworkStart}.ics`,
                  (
                    [
                      ["questionsDue", t.timings.questionsDue],
                      ["fieldworkStart", t.timings.fieldworkStart],
                      ["fieldworkEnd", t.timings.fieldworkEnd],
                      ["deliveryDate", t.timings.delivery],
                    ] as const
                  ).map(([field, label]) => ({
                    uid: `${wave.id}-${field}`,
                    title: `${name} omnibus: ${label}`,
                    day: wave[field],
                  })),
                )
              }
            >
              <Calendar size={16} />
              {t.calendar.addToCalendar}
            </button>
          </section>

          <section className="pf-card" aria-labelledby="pf-pricing">
            <h2 id="pf-pricing" className="pf-label mb-3">
              {t.portal.wave.pricing}
            </h2>
            {free ? (
              <p className="text-[16px] font-bold">{t.portal.wave.freeNote}</p>
            ) : (
              <>
                <dl className="pf-sum">
                  <div>
                    <dt>{fill(t.portal.wave.base, { count: String(wave.includedQuestions) })}</dt>
                    <dd>{freeBase(wave) ? t.price.free : money(wave.basePriceCents, locale)}</dd>
                  </div>
                  <div>
                    <dt>{t.portal.wave.extra}</dt>
                    <dd>{money(wave.extraPriceCents, locale)}</dd>
                  </div>
                </dl>
                <p className="pf-small pf-muted mt-2 text-right">{t.price.exVat}</p>
              </>
            )}
            {wave.maxQuestions !== null && (
              <p className="pf-small mt-3 font-semibold">
                {fill(t.portal.wave.limit, { count: String(wave.maxQuestions) })}
              </p>
            )}
            {!free && <p className="pf-small pf-muted mt-3">{t.portal.wave.perTeam}</p>}
          </section>

          <section className="pf-card" aria-labelledby="pf-language">
            <h2 id="pf-language" className="pf-label mb-3">
              {t.portal.wave.language}
            </h2>
            <p className="text-[15px] leading-[1.5]">
              {fill(t.portal.wave.languageBody, { country: name, language })}
            </p>
          </section>

          {wave.notes && (
            <section className="pf-card" aria-labelledby="pf-notes">
              <h2 id="pf-notes" className="pf-label mb-3">
                {t.portal.wave.notes}
              </h2>
              <p className="whitespace-pre-line text-[15px] leading-[1.5]">{wave.notes}</p>
            </section>
          )}
        </aside>

        <div className="pf-primary pf-stack">
          {booking ? (
            <BookedPanel
              data={data}
              booking={booking}
              t={t}
              locale={locale}
              onChange={change}
              onProblem={problem}
              toast={toast}
            />
          ) : wave.phase === "open" ? (
            <BookForm
              key={wave.id}
              wave={wave}
              t={t}
              locale={locale}
              onBooked={(result) => {
                change(result);
                toast(t.portal.done.booked);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onProblem={problem}
            />
          ) : (
            <Note>{t.portal.wave.notBookable}</Note>
          )}

          {activity.length > 0 && <ActivityLog items={activity} t={t} locale={locale} />}
        </div>
      </div>
    </>
  );
}
