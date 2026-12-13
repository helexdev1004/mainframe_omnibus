"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import { isEmail, isName, isVat, normaliseVat } from "@/lib/validation";
import { api, problemText } from "@/platform/client/api";
import Field from "./Field";
import { Alert, ArrowRight, Check } from "./Icons";

/* ------------------------------------------------------------------ */
/* The request-for-access form.                                        */
/*                                                                     */
/* It checks the fields in the browser, then sends the request to the  */
/* platform, which checks them again, notifies the mainframe team and  */
/* keeps the request for an admin to approve. No account exists until  */
/* then.                                                               */
/* ------------------------------------------------------------------ */

type Copy = Dictionary["register"];
type ErrorKey = keyof Copy["errors"];

const FIELDS = ["firstName", "lastName", "company", "email", "vat"] as const;
type FieldName = (typeof FIELDS)[number];
type Values = Record<FieldName, string>;

const EMPTY: Values = { firstName: "", lastName: "", company: "", email: "", vat: "" };

// What has been typed survives a change of language (same tab only).
const DRAFT_KEY = "mainframe:register";

/** The problem with a field's value, as a key into the error messages, or null. */
function problem(field: FieldName, raw: string): ErrorKey | null {
  const value = raw.trim();
  switch (field) {
    case "firstName":
    case "lastName":
      if (!value) return field;
      return isName(value) ? null : "name";
    case "company":
      return value.length >= 2 ? null : "company";
    case "email":
      if (!value) return "emailRequired";
      return isEmail(value) ? null : "emailInvalid";
    case "vat":
      if (!value) return "vatRequired";
      return isVat(value) ? null : "vatInvalid";
  }
}

const INPUT: Record<FieldName, React.InputHTMLAttributes<HTMLInputElement>> = {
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
  errors: errorCopy,
  locale,
  homeHref,
  loginHref,
}: {
  t: Copy;
  /** messages for what the platform can answer */
  errors: Dictionary["errors"];
  /** the page's language: the team's emails to this person will use it */
  locale: string;
  /** the homepage in this language */
  homeHref: string;
  /** the login page in this language */
  loginHref: string;
}) {
  const id = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  // a field's error shows once it has been left, or once sending was tried
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [sent, setSent] = useState<Values | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const inputs = useRef<Partial<Record<FieldName, HTMLInputElement | null>>>({});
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
    () =>
      Object.fromEntries(
        FIELDS.map((field) => [field, problem(field, values[field])]),
      ) as Record<FieldName, ErrorKey | null>,
    [values],
  );
  const invalid = FIELDS.filter((field) => errors[field]);

  const update = (field: FieldName, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // the draft is a convenience only
    }
  };

  const leave = (field: FieldName) => {
    setTouched((state) => ({ ...state, [field]: true }));
    const tidy = field === "vat" ? values.vat.trim().toUpperCase() : values[field].trim();
    if (tidy !== values[field]) update(field, tidy);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (invalid.length) {
      inputs.current[invalid[0]]?.focus();
      return;
    }
    const request: Values = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      company: values.company.trim(),
      email: values.email.trim(),
      vat: normaliseVat(values.vat),
    };
    setBusy(true);
    setFailure(null);
    try {
      await api("POST /public/access-requests", { ...request, locale });
    } catch (error) {
      // the confirmation is shown only for a request that was really received
      setFailure(problemText(errorCopy, error));
      return;
    } finally {
      setBusy(false);
    }
    setSent(request);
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
      <div className="auth-card">
        <div className="auth-panel auth-success" role="status">
          <span aria-hidden className="auth-success-badge">
            <Check size={30} strokeWidth={2.6} />
          </span>
          <h2 ref={confirmation} tabIndex={-1} className="display auth-success-title">
            {t.success.title}
          </h2>
          <p className="auth-success-body">{body}</p>
          <a href={homeHref} className="btn btn-sun mt-8 h-[54px] w-full text-[16px]">
            {t.success.home}
            <ArrowRight size={18} />
          </a>
          <button type="button" onClick={startAgain} className="auth-text-link mt-5">
            {t.success.again}
          </button>
        </div>
      </div>
    );
  }

  const field = (name: FieldName, placeholder?: string) => {
    const reveal = touched[name] || attempted;
    const error = reveal ? errors[name] : null;
    return (
      <Field
        {...INPUT[name]}
        id={`${id}-${name}`}
        name={name}
        label={t.fields[name]}
        required
        placeholder={placeholder}
        value={values[name]}
        onChange={(event) => update(name, event.target.value)}
        onBlur={() => leave(name)}
        error={error ? t.errors[error] : null}
        hint={name === "vat" ? t.vatHint : undefined}
        ok={reveal && !errors[name]}
        inputRef={(element) => {
          inputs.current[name] = element;
        }}
      />
    );
  };

  return (
    <div className="auth-card">
      {/* noValidate: the messages below replace the browser's own bubbles */}
      <form className="auth-panel" noValidate onSubmit={submit} aria-labelledby={`${id}-title`}>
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

        <div aria-hidden className="auth-spring" />

        {attempted && invalid.length > 0 && (
          <p role="alert" className="field-error mt-6">
            <Alert size={16} strokeWidth={2.2} />
            <span>{t.errors.summary}</span>
          </p>
        )}

        {failure && (
          <p role="alert" className="field-error mt-6">
            <Alert size={16} strokeWidth={2.2} />
            <span>{failure}</span>
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="btn btn-sun mt-6 h-[54px] w-full text-[16px]"
        >
          {busy && <span className="pf-spinner" />}
          {t.submit}
          {!busy && <ArrowRight size={18} />}
        </button>

        <p className="mt-5 text-center text-[14.5px] text-stone">
          {t.haveAccount}{" "}
          <a href={loginHref} className="auth-text-link">
            {t.login}
          </a>
        </p>
      </form>
    </div>
  );
}
