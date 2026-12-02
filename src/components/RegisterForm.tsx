"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Alert, ArrowRight, Check } from "./Icons";

/* ------------------------------------------------------------------ */
/* The request-for-access form.                                        */
/*                                                                     */
/* It validates in the browser and then shows a confirmation.          */
/* NOTHING IS SENT ANYWHERE YET: there is no backend. When there is    */
/* one, `submit` below is the place to call it (and to handle failure).*/
/* ------------------------------------------------------------------ */

type Copy = Dictionary["register"];
type ErrorKey = keyof Copy["errors"];

const FIELDS = ["firstName", "lastName", "company", "email", "vat"] as const;
type Field = (typeof FIELDS)[number];
type Values = Record<Field, string>;

const EMPTY: Values = { firstName: "", lastName: "", company: "", email: "", vat: "" };

// What has been typed survives a change of language (same tab only).
const DRAFT_KEY = "mainframe:register";

/* ---- rules ---- */

// letters from any alphabet, plus the punctuation real names contain
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}'’. -]*$/u;
// something@domain.tld – deliberately loose; only a sent email proves an address
const EMAIL = /^[^\s@]+@([^\s@.]+\.)+[^\s@.]{2,}$/;

/** A tax ID as it would be stored: no spaces, dots, dashes or slashes; upper case. */
const normaliseVat = (value: string) => value.replace(/[\s./-]/g, "").toUpperCase();

/**
 * VAT and tax IDs differ by country (DE123456789, NL123456789B01,
 * CHE-123.456.789, ten digits in Turkey, as few as two digits after "RO"…),
 * so this only rules out what cannot be one: it must be 4–16 letters and
 * digits once separators are removed, with at least two digits.
 */
function validVat(value: string) {
  const id = normaliseVat(value);
  return /^[A-Z0-9]{4,16}$/.test(id) && (id.match(/\d/g)?.length ?? 0) >= 2;
}

/** The problem with a field's value, as a key into the error messages, or null. */
function problem(field: Field, raw: string): ErrorKey | null {
  const value = raw.trim();
  switch (field) {
    case "firstName":
    case "lastName":
      if (!value) return field;
      return NAME.test(value) ? null : "name";
    case "company":
      return value.length >= 2 ? null : "company";
    case "email":
      if (!value) return "emailRequired";
      return EMAIL.test(value) ? null : "emailInvalid";
    case "vat":
      if (!value) return "vatRequired";
      return validVat(value) ? null : "vatInvalid";
  }
}

const INPUT: Record<Field, React.InputHTMLAttributes<HTMLInputElement>> = {
  firstName: { autoComplete: "given-name", maxLength: 60 },
  lastName: { autoComplete: "family-name", maxLength: 60 },
  company: { autoComplete: "organization", maxLength: 120 },
  email: {
    type: "email",
    inputMode: "email",
    autoComplete: "email",
    autoCapitalize: "none",
    spellCheck: false,
    maxLength: 254,
  },
  vat: { autoComplete: "off", autoCapitalize: "characters", spellCheck: false, maxLength: 24 },
};

export default function RegisterForm({
  t,
  homeHref,
}: {
  t: Copy;
  /** the homepage in this language */
  homeHref: string;
}) {
  const id = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  // a field's error shows once it has been left, or once sending was tried
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [sent, setSent] = useState<Values | null>(null);
  const inputs = useRef<Partial<Record<Field, HTMLInputElement | null>>>({});
  const confirmation = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    try {
      const draft = sessionStorage.getItem(DRAFT_KEY);
      if (draft) setValues({ ...EMPTY, ...(JSON.parse(draft) as Partial<Values>) });
    } catch {
      // no storage, or a draft that is not ours: start empty
    }
  }, []);

  // move focus to the confirmation so it is announced and in view
  useEffect(() => {
    if (sent) confirmation.current?.focus();
  }, [sent]);

  const errors = useMemo(
    () => Object.fromEntries(FIELDS.map((field) => [field, problem(field, values[field])])) as Record<Field, ErrorKey | null>,
    [values],
  );
  const invalid = FIELDS.filter((field) => errors[field]);

  const update = (field: Field, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // the draft is a convenience only
    }
  };

  const leave = (field: Field) => {
    setTouched((state) => ({ ...state, [field]: true }));
    const tidy = field === "vat" ? values.vat.trim().toUpperCase() : values[field].trim();
    if (tidy !== values[field]) update(field, tidy);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (invalid.length) {
      inputs.current[invalid[0]]?.focus();
      return;
    }
    // TODO: send the request to the backend here. Until then this only
    // shows the confirmation.
    setSent({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      company: values.company.trim(),
      email: values.email.trim(),
      vat: normaliseVat(values.vat),
    });
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // nothing to clear
    }
  };

  const startAgain = () => {
    setValues(EMPTY);
    setTouched({});
    setAttempted(false);
    setSent(null);
  };

  if (sent) {
    // functions, not strings, as replacements: a "$" typed into a field must
    // not be read as a replacement pattern
    const body = t.success.body
      .replace("{name}", () => sent.firstName)
      .replace("{company}", () => sent.company)
      .replace("{email}", () => sent.email);
    return (
      <div className="reg-card">
        <div className="reg-panel reg-success" role="status">
          <span aria-hidden className="reg-success-badge">
            <Check size={30} strokeWidth={2.6} />
          </span>
          <h2 ref={confirmation} tabIndex={-1} className="display reg-success-title">
            {t.success.title}
          </h2>
          <p className="reg-success-body">{body}</p>
          <a href={homeHref} className="btn btn-sun mt-8 h-[54px] w-full text-[16px]">
            {t.success.home}
            <ArrowRight size={18} />
          </a>
          <button type="button" onClick={startAgain} className="reg-text-link mt-5">
            {t.success.again}
          </button>
        </div>
      </div>
    );
  }

  const field = (name: Field, placeholder?: string) => {
    const reveal = touched[name] || attempted;
    const error = reveal ? errors[name] : null;
    const ok = reveal && !errors[name];
    const inputId = `${id}-${name}`;
    const hint = name === "vat" && !error;
    return (
      <div className="field" data-field={name}>
        <label htmlFor={inputId} className="field-label">
          {t.fields[name]}
        </label>
        <div className="field-control">
          <input
            {...INPUT[name]}
            ref={(element) => {
              inputs.current[name] = element;
            }}
            id={inputId}
            name={name}
            required
            placeholder={placeholder}
            value={values[name]}
            onChange={(event) => update(name, event.target.value)}
            onBlur={() => leave(name)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            className="field-input"
          />
          {ok && (
            <span aria-hidden className="field-ok">
              <Check size={13} strokeWidth={3.2} />
            </span>
          )}
        </div>
        {hint && (
          <p id={`${inputId}-hint`} className="field-hint">
            {t.vatHint}
          </p>
        )}
        {error && (
          <p id={`${inputId}-error`} className="field-error">
            <Alert size={16} strokeWidth={2.2} />
            <span>{t.errors[error]}</span>
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="reg-card">
      {/* noValidate: the messages below replace the browser's own bubbles */}
      <form className="reg-panel" noValidate onSubmit={submit} aria-labelledby={`${id}-title`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id={`${id}-title`} className="text-[22px] font-bold tracking-[-0.015em]">
            {t.formTitle}
          </h2>
          <p className="text-[13.5px] font-medium text-stone">{t.formHint}</p>
        </div>

        <div className="mt-6 grid gap-x-4 gap-y-5 sm:grid-cols-2">
          {field("firstName")}
          {field("lastName")}
          <div className="sm:col-span-2">{field("company")}</div>
          <div className="sm:col-span-2">{field("email", t.emailPlaceholder)}</div>
          <div className="sm:col-span-2">{field("vat", t.vatPlaceholder)}</div>
        </div>

        {attempted && invalid.length > 0 && (
          <p role="alert" className="field-error mt-6">
            <Alert size={16} strokeWidth={2.2} />
            <span>{t.errors.summary}</span>
          </p>
        )}

        <button type="submit" className="btn btn-sun mt-6 h-[54px] w-full text-[16px]">
          {t.submit}
          <ArrowRight size={18} />
        </button>

        <p className="mt-5 text-center text-[14.5px] text-stone">
          {t.haveAccount}{" "}
          <a href="#" className="reg-text-link">
            {t.login}
          </a>
        </p>
      </form>
    </div>
  );
}
