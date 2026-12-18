"use client";

import { useId, useState } from "react";
import { api } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import { languageList } from "@/platform/core/markets";
import type { AdminBooking, AdminWaveDetail, ExportRow, Question, Settings } from "@/platform/core/types";
import { ArrowRight } from "../Icons";
import { Download } from "../platform/icons";
import { Dialog, LoadProblem, Loading, Submit, TextArea } from "../platform/ui";
import { WaveTimeline } from "../platform/wave";
import {
  ConfirmDelete,
  day,
  downloadCsv,
  errorMessage,
  euros,
  Failure,
  fieldMessage,
  fieldsOf,
  Market,
  moment,
  PHASES,
  StatusChip,
  TYPES,
  type AdminView,
} from "./common";
import { QUESTION_HEADER, questionRow } from "./export";
import WaveForm from "./WaveForm";

const TIMINGS = {
  title: "Timings",
  questionsDue: "Questions to be received by",
  fieldworkStart: "Start of fieldwork",
  fieldworkEnd: "End of fieldwork",
  delivery: "Data and tabulations delivered",
};

/** An admin correcting a question – also after the client's deadline. */
function QuestionEditor({
  question,
  onClose,
  onSaved,
}: {
  question: Question;
  onClose: () => void;
  onSaved: () => void;
}) {
  const id = useId();
  const [text, setText] = useState(question.text);
  const [answers, setAnswers] = useState(question.answers);
  const [instructions, setInstructions] = useState(question.instructions);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailure(null);
    try {
      await api("POST /admin/questions/update", { id: question.id, text, answers, instructions });
      onSaved();
    } catch (error) {
      setFields(fieldsOf(error));
      setFailure(errorMessage(error));
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={save} className="grid gap-4">
      <TextArea
        id={`${id}-text`}
        label="Question"
        rows={4}
        maxLength={1500}
        value={text}
        onChange={(event) => setText(event.target.value)}
        error={fieldMessage(fields.text)}
      />
      <TextArea
        id={`${id}-answers`}
        label="Answer options"
        optional="one per line"
        rows={4}
        maxLength={2000}
        value={answers}
        onChange={(event) => setAnswers(event.target.value)}
      />
      <TextArea
        id={`${id}-instructions`}
        label="Question type / instructions"
        rows={2}
        maxLength={1500}
        value={instructions}
        onChange={(event) => setInstructions(event.target.value)}
      />
      <p className="pf-small pf-muted">The change is recorded in the booking&rsquo;s activity, which the client sees.</p>
      <Failure message={failure} />
      <div className="pf-dialog-actions mt-0">
        <Submit busy={busy} className="btn btn-sun pf-btn">
          Save question
        </Submit>
        <button type="button" className="btn pf-btn-plain pf-btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function BookingCard({
  booking,
  onEdit,
  onRemove,
  onCancel,
  onDelete,
}: {
  booking: AdminBooking;
  onEdit: (question: Question) => void;
  onRemove: (question: Question) => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const active = booking.status === "active";
  return (
    <article className="pf-card" data-cancelled={!active || undefined}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[19px] font-bold tracking-[-0.015em]">{booking.group.name}</h3>
          <p className="pf-small pf-muted">
            Booked by {booking.by.name} on {moment(booking.createdAt)}
            {booking.reference && ` · Reference: ${booking.reference}`}
          </p>
        </div>
        <div className="text-right">
          {active ? (
            <p className="text-[19px] font-bold">{euros(booking.totalCents)}</p>
          ) : (
            <span className="pf-chip" data-tone="bad">
              {/* a moment, in the reader's time zone (day() is for calendar dates) */}
              Cancelled {booking.cancelledAt ? moment(booking.cancelledAt) : ""}
            </span>
          )}
          <p className="pf-small pf-muted">Questions: {booking.questions.length}</p>
        </div>
      </div>

      {booking.questions.length > 0 && (
        <ol className="mt-4">
          {booking.questions.map((question) => {
            const answers = question.answers.split("\n").map((answer) => answer.trim()).filter(Boolean);
            return (
              <li key={question.id} className="pf-question">
                <span className="pf-question-number">{question.position}</span>
                <div className="min-w-0">
                  <p className="pf-question-text">{question.text}</p>
                  {answers.length > 0 && (
                    <ul className="pf-answers">
                      {answers.map((answer, index) => (
                        <li key={index}>{answer}</li>
                      ))}
                    </ul>
                  )}
                  {question.instructions && <p className="pf-question-en">{question.instructions}</p>}
                  <div className="pf-question-meta">
                    <span>
                      {question.by.name} · {moment(question.createdAt)}
                      {question.updatedAt && ` · edited ${moment(question.updatedAt)}`}
                    </span>
                    <span className="pf-chip" data-tone="soft">
                      {booking.basePriceCents === 0 && booking.extraPriceCents === 0
                        ? "Free"
                        : question.priceCents
                          ? `+ ${euros(question.priceCents)}`
                          : "Included in base price"}
                    </span>
                    {active && (
                      <span className="pf-question-actions">
                        <button type="button" className="pf-text-btn" onClick={() => onEdit(question)}>
                          Edit
                        </button>
                        {booking.questions.length > 1 && (
                          <button
                            type="button"
                            className="pf-text-btn"
                            data-tone="bad"
                            onClick={() => onRemove(question)}
                          >
                            Remove
                          </button>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <hr className="pf-rule" />
      <div className="flex flex-wrap items-center gap-3">
        {active && (
          <button type="button" className="btn pf-btn-danger pf-btn-sm" onClick={onCancel}>
            Cancel this booking
          </button>
        )}
        <button type="button" className="pf-text-btn pf-text-danger ml-auto" onClick={onDelete}>
          Delete booking
        </button>
      </div>
    </article>
  );
}

export default function WaveDetail({ id, route, toast }: AdminView & { id: string }) {
  const state = useLoad<AdminWaveDetail>("GET /admin/wave", { id });
  const settings = useLoad<Settings>("GET /admin/settings");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const [removing, setRemoving] = useState<Question | null>(null);
  const [cancelling, setCancelling] = useState<AdminBooking | null>(null);
  const [cancelNote, setCancelNote] = useState("");
  const [deletingBooking, setDeletingBooking] = useState<AdminBooking | null>(null);
  const formId = useId();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const back = (
    <a {...route.link({ tab: "waves" })} className="pf-back">
      <ArrowRight size={16} />
      All waves
    </a>
  );

  if (!state.data) {
    return (
      <>
        {back}
        {state.error ? (
          <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
        ) : (
          <Loading label="Loading…" />
        )}
      </>
    );
  }

  const { wave, bookings, today } = state.data;
  const active = bookings.filter((booking) => booking.status === "active");
  const total = active.reduce((sum, booking) => sum + booking.totalCents, 0);
  const questions = active.reduce((sum, booking) => sum + booking.questions.length, 0);

  const run = async (work: () => Promise<unknown>, message: string, after?: () => void) => {
    setBusy(true);
    setFailure(null);
    try {
      await work();
      toast(message);
      // `after` leaves this page (a deleted wave); otherwise show what changed
      if (after) after();
      else await state.reload();
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
      setRemoving(null);
      setCancelling(null);
      setCancelNote("");
    }
  };

  const exportQuestions = () => {
    const rows: ExportRow[] = active.flatMap((booking) =>
      booking.questions.map((item) => ({
        market: wave.market,
        type: wave.type,
        questionsDue: wave.questionsDue,
        fieldworkStart: wave.fieldworkStart,
        fieldworkEnd: wave.fieldworkEnd,
        deliveryDate: wave.deliveryDate,
        group: booking.group.name,
        reference: booking.reference,
        position: item.position,
        text: item.text,
        answers: item.answers,
        instructions: item.instructions,
        addedBy: item.by.name,
        addedAt: item.createdAt,
        priceCents: item.priceCents,
      })),
    );
    downloadCsv(`omnibus-${wave.market}-${wave.fieldworkStart}-questions.csv`, QUESTION_HEADER, rows.map(questionRow));
  };

  return (
    <>
      {back}
      <div className="pf-head">
        <div className="min-w-0">
          <h1 className="pf-title">
            <Market code={wave.market} size={40} />
          </h1>
          <p className="pf-wave-sub mt-2 flex flex-wrap items-center gap-2">
            <span>
              {TYPES[wave.type]} · {PHASES[wave.phase]}
            </span>
            <StatusChip status={wave.status} />
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-ink pf-btn" onClick={() => setEditing(true)}>
            Edit wave
          </button>
          <button type="button" className="btn pf-btn-plain pf-btn" disabled={!questions} onClick={exportQuestions}>
            <Download size={17} />
            Questions (CSV)
          </button>
          {bookings.length === 0 && (
            <button type="button" className="btn pf-btn-danger pf-btn" onClick={() => setDeleting(true)}>
              Delete
            </button>
          )}
        </div>
      </div>

      {failure && (
        <p role="alert" className="field-error mb-4">
          {failure}
        </p>
      )}

      <div className="pf-split">
        <aside className="pf-side pf-stack">
          <section className="pf-card">
            <h2 className="pf-label mb-4">Timings</h2>
            <WaveTimeline wave={wave} t={TIMINGS} locale="en-GB" />
          </section>
          <section className="pf-card">
            <h2 className="pf-label mb-3">Terms</h2>
            <dl className="pf-sum">
              <div>
                <dt>Base price · first {wave.includedQuestions} questions</dt>
                <dd>{euros(wave.basePriceCents)}</dd>
              </div>
              <div>
                <dt>Each additional question</dt>
                <dd>{euros(wave.extraPriceCents)}</dd>
              </div>
              <div>
                <dt>Most questions per group</dt>
                <dd>{wave.maxQuestions ?? "No limit"}</dd>
              </div>
              <div>
                <dt>Interviews</dt>
                <dd>{wave.sampleSize.toLocaleString("en-GB")}</dd>
              </div>
              <div>
                <dt>Fieldwork language</dt>
                <dd>{languageList(wave.languages, "en")}</dd>
              </div>
            </dl>
            {wave.notes && <p className="pf-small mt-4 whitespace-pre-line">{wave.notes}</p>}
          </section>
        </aside>

        <div className="pf-primary pf-stack">
          <section className="pf-card pf-totals">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="pf-label">Bookings</p>
                <p className="pf-stat-value">{active.length}</p>
              </div>
              <div>
                <p className="pf-label">Questions</p>
                <p className="pf-stat-value">{questions}</p>
              </div>
              <div>
                <p className="pf-label">Booked</p>
                <p className="pf-stat-value">
                  <span className="pf-mark">{euros(total)}</span>
                </p>
              </div>
            </div>
          </section>

          {bookings.length ? (
            bookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onEdit={setQuestion}
                onRemove={setRemoving}
                onCancel={() => setCancelling(booking)}
                onDelete={() => setDeletingBooking(booking)}
              />
            ))
          ) : (
            <p className="pf-empty">No client has booked this wave yet.</p>
          )}
        </div>
      </div>

      <Dialog open={editing} onClose={() => setEditing(false)} title="Edit wave" closeLabel="Close" wide>
        {editing &&
          (settings.data ? (
            <WaveForm
              wave={wave}
              defaults={settings.data}
              today={today}
              onClose={() => setEditing(false)}
              onSaved={(message) => {
                setEditing(false);
                toast(message);
                void state.reload();
              }}
            />
          ) : (
            <Loading label="Loading…" />
          ))}
      </Dialog>

      <Dialog open={question !== null} onClose={() => setQuestion(null)} title="Edit question" closeLabel="Close" wide>
        {question && (
          <QuestionEditor
            question={question}
            onClose={() => setQuestion(null)}
            onSaved={() => {
              setQuestion(null);
              toast("The question is saved.");
              void state.reload();
            }}
          />
        )}
      </Dialog>

      <Dialog open={removing !== null} onClose={() => setRemoving(null)} title="Remove this question?" closeLabel="Close">
        <p className="pf-muted">The client group&rsquo;s total is recalculated. The client sees this in the booking&rsquo;s activity.</p>
        <div className="pf-dialog-actions">
          <button
            type="button"
            className="btn pf-btn-danger pf-btn"
            disabled={busy}
            onClick={() =>
              removing && run(() => api("POST /admin/questions/delete", { id: removing.id }), "The question is removed.")
            }
          >
            Remove question
          </button>
          <button type="button" className="btn pf-btn-plain pf-btn" onClick={() => setRemoving(null)}>
            Cancel
          </button>
        </div>
      </Dialog>

      <Dialog
        open={cancelling !== null}
        onClose={() => setCancelling(null)}
        title={`Cancel the booking of ${cancelling?.group.name ?? ""}?`}
        closeLabel="Close"
      >
        <p className="pf-muted">
          All of this group&rsquo;s questions in this wave are withdrawn. The group can book the wave again while it is open.
        </p>
        <p className="pf-muted mt-3">
          Everyone in {cancelling?.group.name ?? "the group"} is emailed that the booking is cancelled, in their own
          language. Their replies come to the team&rsquo;s inbox.
        </p>
        <div className="mt-4">
          <TextArea
            id={`${formId}-cancel-note`}
            label="Message to the client"
            optional="optional"
            hint="Added to the email, e.g. why the booking was cancelled."
            rows={3}
            maxLength={1000}
            value={cancelNote}
            onChange={(event) => setCancelNote(event.target.value)}
          />
        </div>
        <div className="pf-dialog-actions">
          <button
            type="button"
            className="btn pf-btn-danger pf-btn"
            disabled={busy}
            onClick={() =>
              cancelling &&
              run(
                () => api("POST /admin/bookings/cancel", { id: cancelling.id, note: cancelNote }),
                `The booking is cancelled, and ${cancelling.group.name} has been emailed.`,
              )
            }
          >
            Cancel booking
          </button>
          <button type="button" className="btn pf-btn-plain pf-btn" onClick={() => setCancelling(null)}>
            Keep it
          </button>
        </div>
      </Dialog>

      <ConfirmDelete
        open={deletingBooking !== null}
        onClose={() => setDeletingBooking(null)}
        title={`Delete the booking of ${deletingBooking?.group.name ?? ""}?`}
        confirm="Delete booking"
        onConfirm={async () => {
          if (!deletingBooking) return;
          await api("POST /admin/bookings/delete", { id: deletingBooking.id });
          setDeletingBooking(null);
          toast(`The booking of ${deletingBooking.group.name} is deleted.`);
          await state.reload();
        }}
      >
        <p className="pf-muted">
          The booking goes for good, with its {deletingBooking?.questions.length ?? 0}{" "}
          {deletingBooking?.questions.length === 1 ? "question" : "questions"}: it leaves the totals, the spreadsheets
          and the client&rsquo;s portal. No one is emailed.
        </p>
        {deletingBooking?.status === "active" && (
          <p className="pf-muted mt-3">
            To tell {deletingBooking.group.name}, use <strong>Cancel this booking</strong> instead: they are emailed, and
            the booking stays on record as cancelled. Delete is for test bookings.
          </p>
        )}
      </ConfirmDelete>

      <Dialog open={deleting} onClose={() => setDeleting(false)} title="Delete this wave?" closeLabel="Close">
        <p className="pf-muted">Nobody has booked it, so nothing else is affected.</p>
        <div className="pf-dialog-actions">
          <button
            type="button"
            className="btn pf-btn-danger pf-btn"
            disabled={busy}
            onClick={() =>
              run(
                () => api("POST /admin/waves/delete", { id: wave.id }),
                "The wave is deleted.",
                () => route.go({ tab: "waves" }),
              )
            }
          >
            Delete wave
          </button>
          <button type="button" className="btn pf-btn-plain pf-btn" onClick={() => setDeleting(false)}>
            Cancel
          </button>
        </div>
      </Dialog>
    </>
  );
}
