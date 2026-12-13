"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import { isEmail } from "@/lib/validation";
import { api, problemText, rememberAccount } from "@/platform/client/api";
import type { Me } from "@/platform/core/types";
import { BASE_PATH } from "@/platform/mode";
import Field from "./Field";
import { Alert, ArrowRight, Eye, EyeOff } from "./Icons";

/* ------------------------------------------------------------------ */
/* The login form.                                                     */
/*                                                                     */
/* It checks that both fields are filled in, then asks the platform to */
/* log the visitor in. On success they go to where they were heading:  */
/* the wave they wanted to book, the client portal, or – for the       */
/* mainframe team – the admin dashboard.                               */
/* ------------------------------------------------------------------ */

type Copy = Dictionary["login"];

// The email survives a change of language (same tab only). The password
// is never stored.
const DRAFT_KEY = "mainframe:login";

/** The demo site's list of sample accounts fills the form through this event. */
export const FILL_EVENT = "mainframe:fill-login";
export type FillDetail = { email: string; password: string };

export default function LoginForm({
  t,
  errors,
  portalHref,
  passwordHref,
}: {
  t: Copy;
  /** messages for what the platform can answer */
  errors: Dictionary["errors"];
  /** the client portal in this language */
  portalHref: string;
  /** the "forgot password" page in this language */
  passwordHref: string;
}) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [revealed, setRevealed] = useState(false);
  // a field's error shows once it has been left, or once sending was tried
  const [touched, setTouched] = useState({ email: false, password: false });
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const draft = sessionStorage.getItem(DRAFT_KEY);
      if (draft) setEmail(draft);
    } catch {
      // no storage: start empty
    }
    const fillIn = (event: Event) => {
      const detail = (event as CustomEvent<FillDetail>).detail;
      setEmail(detail.email);
      setPassword(detail.password);
      setFailure(null);
      passwordInput.current?.focus();
    };
    window.addEventListener(FILL_EVENT, fillIn);
    return () => window.removeEventListener(FILL_EVENT, fillIn);
  }, []);

  const emailProblem = !email.trim()
    ? t.errors.emailRequired
    : isEmail(email)
      ? null
      : t.errors.emailInvalid;
  // only "is there one": whether it is the right one is the platform's to say
  const passwordProblem = password ? null : t.errors.passwordRequired;

  const changeEmail = (value: string) => {
    setEmail(value);
    setFailure(null);
    try {
      sessionStorage.setItem(DRAFT_KEY, value.trim());
    } catch {
      // the draft is a convenience only
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (emailProblem) {
      emailInput.current?.focus();
      return;
    }
    if (passwordProblem) {
      passwordInput.current?.focus();
      return;
    }

    setBusy(true);
    setFailure(null);
    try {
      const { user } = await api<Me>("POST /auth/login", { email: email.trim(), password, remember });
      if (!user) throw new Error("no user");
      rememberAccount(user);
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // nothing to clear
      }
      // "Book now" on a wave sent the visitor here with ?next=wave:<id>
      const next = new URLSearchParams(window.location.search).get("next") ?? "";
      const wave = next.startsWith("wave:") ? next.slice(5) : "";
      window.location.assign(
        user.role === "admin"
          ? `${BASE_PATH}/admin/`
          : wave
            ? `${portalHref}?view=wave&id=${encodeURIComponent(wave)}`
            : portalHref,
      );
      // the button stays busy until the next page takes over
    } catch (error) {
      setFailure(problemText(errors, error));
      setBusy(false);
      passwordInput.current?.focus();
    }
  };

  const showEmail = touched.email || attempted;
  const showPassword = touched.password || attempted;

  return (
    <div className="auth-card">
      {/* noValidate: the messages below replace the browser's own bubbles */}
      <form className="auth-panel" noValidate onSubmit={submit} aria-labelledby={`${id}-title`}>
        <h2 id={`${id}-title`} className="text-[22px] font-bold tracking-[-0.015em]">
          {t.formTitle}
        </h2>

        <div className="mt-6 grid gap-y-5">
          <Field
            id={`${id}-email`}
            name="email"
            label={t.fields.email}
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            required
            placeholder={t.emailPlaceholder}
            value={email}
            onChange={(event) => changeEmail(event.target.value)}
            onBlur={() => {
              setTouched((state) => ({ ...state, email: true }));
              if (email !== email.trim()) setEmail(email.trim());
            }}
            error={showEmail ? emailProblem : null}
            ok={showEmail && !emailProblem}
            inputRef={emailInput}
          />

          <Field
            id={`${id}-password`}
            name="password"
            label={t.fields.password}
            type={revealed ? "text" : "password"}
            autoComplete="current-password"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={256}
            required
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setFailure(null);
            }}
            onBlur={() => setTouched((state) => ({ ...state, password: true }))}
            error={showPassword ? passwordProblem : null}
            inputRef={passwordInput}
            aside={
              <a href={passwordHref} className="auth-text-link text-[13.5px]">
                {t.forgot}
              </a>
            }
            trailing={
              <button
                type="button"
                className="field-toggle"
                aria-label={revealed ? t.hidePassword : t.showPassword}
                aria-pressed={revealed}
                onClick={() => setRevealed((value) => !value)}
              >
                {revealed ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            }
          />
        </div>

        <label className="auth-check mt-5">
          <input
            type="checkbox"
            name="remember"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          {t.remember}
        </label>

        <div aria-hidden className="auth-spring" />

        {attempted && (emailProblem || passwordProblem) && (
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
      </form>
    </div>
  );
}
