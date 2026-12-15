"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import { isEmail, isName } from "@/lib/validation";
import { api, ApiProblem, problemText } from "@/platform/client/api";
import type { MeetingSlots } from "@/platform/core/types";
import { meetingTime } from "@/platform/format";
import { downloadIcs } from "@/platform/ics";
import Field from "./Field";
import { Alert, ArrowRight, Check } from "./Icons";
import { Calendar } from "./platform/icons";
import CalBooking from "./platform/CalBooking";
import SlotPicker from "./platform/SlotPicker";
import { TextArea } from "./platform/ui";

/* ------------------------------------------------------------------ */
/* The "Book a meeting" form.                                          */
/*                                                                     */
/* The visitor picks a free time in the team's calendar and gives      */
/* their details; the platform checks that the time is still free,     */
/* books it, and emails both sides. If no time can be booked online    */
/* (none set up, or the calendar cannot be loaded), the visitor writes */
/* when suits them instead, and the team replies to agree a time.      */
/* ------------------------------------------------------------------ */

type Copy = Dictionary["meeting"];

const TEXT_FIELDS = ["firstName", "lastName", "company", "email", "phone", "times", "topic"] as const;
type TextField = (typeof TEXT_FIELDS)[number];
type Values = Record<TextField, string> & { format: "video" | "phone" };

const EMPTY: Values = {
  firstName: "",
  lastName: "",
  company: "",
  email: "",
  phone: "",
  times: "",
  topic: "",
  format: "video",
};

// What has been typed survives a change of language (same tab only).
const DRAFT_KEY = "mainframe:meeting";

const PHONE = /^\+?[\d\s().-]{6,30}$/;
const isPhone = (value: string) => PHONE.test(value.trim()) && /\d{6}/.test(value.replace(/\D/g, ""));

type Sent = Values & { id: string; startsAt: string | null; minutes: number };

export default function MeetingForm({
  t,
  labels,
  register,
  errors,
  optional,
  loading,
  locale,
  homeHref,
}: {
  t: Copy;
  /** name, company and email are labelled as on the registration page */
  labels: Dictionary["register"]["fields"];
  /** …and checked with its messages */
  register: Pick<Dictionary["register"], "errors" | "emailPlaceholder">;
  /** messages for what the platform can answer */
  errors: Dictionary["errors"];
  /** the word "optional", beside fields that may stay empty */
  optional: string;
  /** "Loading…", while an outside calendar loads */
  loading: string;
  /** the page's language: the confirmation email uses it */
  locale: string;
  homeHref: string;
}) {
  const id = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  const [slots, setSlots] = useState<MeetingSlots | null>(null);
  const [slotsFailed, setSlotsFailed] = useState(false);
  const [startsAt, setStartsAt] = useState<string | null>(null);
  const [touched, setTouched] = useState<Partial<Record<TextField, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const inputs = useRef<Partial<Record<TextField, HTMLInputElement | null>>>({});
  const picker = useRef<HTMLDivElement>(null);
  const confirmation = useRef<HTMLHeadingElement>(null);

  const loadSlots = useCallback(async () => {
    try {
      setSlots(await api<MeetingSlots>("GET /public/meeting-slots"));
      setSlotsFailed(false);
    } catch {
      setSlotsFailed(true);
    }
  }, []);

  useEffect(() => {
    void loadSlots();
    try {
      const draft = sessionStorage.getItem(DRAFT_KEY);
      if (draft) setValues({ ...EMPTY, ...(JSON.parse(draft) as Partial<Values>) });
    } catch {
      // no storage, or a draft that is not ours: start empty
    }
  }, [loadSlots]);

  useEffect(() => {
    if (sent) confirmation.current?.focus();
  }, [sent]);

  // the calendar, when there are times to choose from; otherwise words
  const calendar = slots !== null && slots.days.length > 0;
  const fallback = slotsFailed || (slots !== null && slots.days.length === 0);

  const problems = useMemo(() => {
    const e = register.errors;
    const name = (value: string, missing: string) => (!value.trim() ? missing : isName(value) ? null : e.name);
    return {
      firstName: name(values.firstName, e.firstName),
      lastName: name(values.lastName, e.lastName),
      company: values.company.trim().length >= 2 ? null : e.company,
      email: !values.email.trim() ? e.emailRequired : isEmail(values.email) ? null : e.emailInvalid,
      phone: values.phone.trim()
        ? isPhone(values.phone)
          ? null
          : t.errors.phoneInvalid
        : values.format === "phone"
          ? t.errors.phoneRequired
          : null,
      times: fallback && !values.times.trim() ? errors.field.required : null,
      topic: null,
    } satisfies Record<TextField, string | null>;
  }, [values, register.errors, t.errors, errors.field.required, fallback]);

  const slotProblem = calendar && !startsAt ? t.errors.slotRequired : null;
  const invalid = TEXT_FIELDS.filter((field) => problems[field]);

  const update = (next: Values) => {
    setValues(next);
    setFailure(null);
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // the draft is a convenience only
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (slotProblem) {
      picker.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    if (invalid.length) {
      inputs.current[invalid[0]]?.focus();
      return;
    }
    const trimmed = Object.fromEntries(TEXT_FIELDS.map((field) => [field, values[field].trim()])) as Record<
      TextField,
      string
    >;
    const request = {
      ...values,
      ...trimmed,
      times: calendar ? "" : trimmed.times,
      startsAt: calendar ? startsAt : null,
    };
    setBusy(true);
    setFailure(null);
    try {
      const result = await api<{ id: string; status: "booked" | "pending" }>("POST /public/meeting-requests", {
        ...request,
        locale,
      });
      setSent({ ...request, id: result.id, minutes: slots?.minutes ?? 30 });
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // nothing to clear
      }
    } catch (error) {
      if (error instanceof ApiProblem && error.code === "slotTaken") {
        // someone was quicker: show what is still free
        setStartsAt(null);
        setFailure(t.errors.slotTaken);
        await loadSlots();
        picker.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      } else {
        // the confirmation is shown only for a request that was really received
        setFailure(problemText(errors, error));
      }
    } finally {
      setBusy(false);
    }
  };

  // until the platform says how meetings are booked, a loading card (not a
  // glimpse of a form that may not be used)
  if (slots === null && !slotsFailed) {
    return (
      <div className="auth-panel cal-panel" aria-busy="true">
        <p className="cal-loading">{loading}</p>
      </div>
    );
  }

  // the team books meetings on an outside page (Cal.com): show that instead
  if (slots?.link) {
    return <CalBooking link={slots.link} openLabel={t.openExternal} loadingLabel={loading} />;
  }

  if (sent) {
    const how = sent.format === "video" ? t.howVideo : t.howPhone.replace("{phone}", () => sent.phone);
    const when = sent.startsAt ? meetingTime(sent.startsAt, locale) : "";
    // functions as replacements: a "$" typed into a field must not be read as a pattern
    const body = (sent.startsAt ? t.booked.body : t.success.body)
      .replace("{name}", () => sent.firstName)
      .replace("{when}", () => when)
      .replace("{email}", () => sent.email);
    return (
      <div className="auth-card">
        <div className="auth-panel auth-success" role="status">
          <span aria-hidden className="auth-success-badge">
            <Check size={30} strokeWidth={2.6} />
          </span>
          <h2 ref={confirmation} tabIndex={-1} className="display auth-success-title">
            {sent.startsAt ? t.booked.title : t.success.title}
          </h2>
          <p className="auth-success-body">{body}</p>
          {sent.startsAt && <p className="auth-success-body mt-2">{how}</p>}
          {sent.startsAt && (
            <button
              type="button"
              className="btn btn-ink mt-8 h-[54px] w-full text-[16px]"
              onClick={() =>
                downloadIcs("mainframe-meeting.ics", [
                  {
                    uid: `meeting-${sent.id}`,
                    title: t.calendarTitle,
                    description: [how, sent.topic].filter(Boolean).join("\n\n"),
                    start: sent.startsAt ?? undefined,
                    minutes: sent.minutes,
                  },
                ])
              }
            >
              <Calendar size={18} />
              {t.booked.addToCalendar}
            </button>
          )}
          <a
            href={homeHref}
            className={`btn btn-sun h-[54px] w-full text-[16px] ${sent.startsAt ? "mt-3" : "mt-8"}`}
          >
            {t.success.home}
            <ArrowRight size={18} />
          </a>
          <button
            type="button"
            onClick={() => {
              setValues(EMPTY);
              setTouched({});
              setAttempted(false);
              setStartsAt(null);
              setSent(null);
              void loadSlots();
            }}
            className="auth-text-link mt-5"
          >
            {t.success.again}
          </button>
        </div>
      </div>
    );
  }

  const shown = (field: TextField) => (touched[field] || attempted ? problems[field] : null);
  const input = (
    field: "firstName" | "lastName" | "company" | "email",
    label: string,
    extra: React.InputHTMLAttributes<HTMLInputElement>,
  ) => (
    <Field
      {...extra}
      id={`${id}-${field}`}
      name={field}
      label={label}
      required
      value={values[field]}
      onChange={(event) => update({ ...values, [field]: event.target.value })}
      onBlur={() => {
        setTouched((state) => ({ ...state, [field]: true }));
        if (values[field] !== values[field].trim()) update({ ...values, [field]: values[field].trim() });
      }}
      error={shown(field)}
      ok={(touched[field] || attempted) && !problems[field] && Boolean(values[field].trim())}
      inputRef={(element) => {
        inputs.current[field] = element;
      }}
    />
  );

  return (
    <div className="auth-card">
      {/* noValidate: the messages below replace the browser's own bubbles */}
      <form className="auth-panel" noValidate onSubmit={submit} aria-labelledby={`${id}-title`}>
        <h2 id={`${id}-title`} className="text-[22px] font-bold tracking-[-0.015em]">
          {t.formTitle}
        </h2>

        <div ref={picker} className="mt-6">
          {calendar && slots ? (
            <SlotPicker
              id={`${id}-slot`}
              slots={slots}
              value={startsAt}
              onChange={(value) => {
                setStartsAt(value);
                setFailure(null);
              }}
              locale={locale}
              t={t}
              error={attempted ? slotProblem : null}
            />
          ) : fallback ? (
            <div className="grid gap-4">
              <p className="pf-note" data-tone="plain">
                <Calendar size={18} />
                <span>{t.noSlots}</span>
              </p>
              <Field
                id={`${id}-times`}
                name="times"
                label={t.fields.times}
                maxLength={300}
                required
                value={values.times}
                onChange={(event) => update({ ...values, times: event.target.value })}
                onBlur={() => setTouched((state) => ({ ...state, times: true }))}
                hint={t.timesHint}
                error={shown("times")}
                inputRef={(element) => {
                  inputs.current.times = element;
                }}
              />
            </div>
          ) : (
            <div className="pf-cal grid h-[340px] place-items-center" role="status">
              <span className="pf-spinner" />
            </div>
          )}
        </div>

        <div className="mt-7 grid gap-x-4 gap-y-5 sm:grid-cols-2">
          {input("firstName", labels.firstName, { autoComplete: "given-name", maxLength: 60 })}
          {input("lastName", labels.lastName, { autoComplete: "family-name", maxLength: 60 })}
          <div className="sm:col-span-2">
            {input("company", labels.company, { autoComplete: "organization", maxLength: 120 })}
          </div>
          <div className="sm:col-span-2">
            {input("email", labels.email, {
              type: "email",
              inputMode: "email",
              autoComplete: "email",
              autoCapitalize: "none",
              spellCheck: false,
              maxLength: 254,
              placeholder: register.emailPlaceholder,
            })}
          </div>

          <fieldset className="sm:col-span-2">
            <legend className="field-label">{t.fields.format}</legend>
            <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-2">
              {(["video", "phone"] as const).map((format) => (
                <label key={format} className="pf-check">
                  <input
                    type="radio"
                    name={`${id}-format`}
                    value={format}
                    checked={values.format === format}
                    onChange={() => update({ ...values, format })}
                  />
                  {format === "video" ? t.fields.video : t.fields.call}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="sm:col-span-2">
            <Field
              id={`${id}-phone`}
              name="phone"
              label={t.fields.phone}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={30}
              placeholder={t.phonePlaceholder}
              required={values.format === "phone"}
              optional={values.format === "phone" ? undefined : optional}
              value={values.phone}
              onChange={(event) => update({ ...values, phone: event.target.value })}
              onBlur={() => setTouched((state) => ({ ...state, phone: true }))}
              hint={values.format === "phone" ? undefined : t.phoneHint}
              error={shown("phone")}
              inputRef={(element) => {
                inputs.current.phone = element;
              }}
            />
          </div>

          <div className="sm:col-span-2">
            <TextArea
              id={`${id}-topic`}
              label={t.fields.topic}
              optional={optional}
              hint={t.topicHint}
              rows={4}
              maxLength={2000}
              value={values.topic}
              onChange={(event) => update({ ...values, topic: event.target.value })}
            />
          </div>
        </div>

        <div aria-hidden className="auth-spring" />

        {attempted && (invalid.length > 0 || slotProblem) && (
          <p role="alert" className="field-error mt-6">
            <Alert size={16} strokeWidth={2.2} />
            <span>{register.errors.summary}</span>
          </p>
        )}
        {failure && (
          <p role="alert" className="field-error mt-6">
            <Alert size={16} strokeWidth={2.2} />
            <span>{failure}</span>
          </p>
        )}

        <button type="submit" disabled={busy || (!calendar && !fallback)} className="btn btn-sun mt-6 h-[54px] w-full text-[16px]">
          {busy && <span className="pf-spinner" />}
          {calendar ? t.submit : t.submitRequest}
          {!busy && <ArrowRight size={18} />}
        </button>
      </form>
    </div>
  );
}
