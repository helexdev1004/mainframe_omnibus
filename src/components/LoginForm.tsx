"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { isEmail } from "@/lib/validation";
import Field from "./Field";
import { Alert, ArrowRight, Eye, EyeOff, Info } from "./Icons";

/* ------------------------------------------------------------------ */
/* The login form.                                                     */
/*                                                                     */
/* It validates in the browser and nothing more. THERE IS NO SIGN-IN   */
/* YET: a correctly filled form shows a notice saying so, rather than  */
/* pretending to succeed or to reject the password. `submit` below is  */
/* where the real call belongs.                                        */
/* ------------------------------------------------------------------ */

type Copy = Dictionary["login"];

// The email survives a change of language (same tab only). The password
// is never stored.
const DRAFT_KEY = "mainframe:login";

export default function LoginForm({ t }: { t: Copy }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [revealed, setRevealed] = useState(false);
  // a field's error shows once it has been left, or once sending was tried
  const [touched, setTouched] = useState({ email: false, password: false });
  const [attempted, setAttempted] = useState(false);
  const [notice, setNotice] = useState(false);
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const draft = sessionStorage.getItem(DRAFT_KEY);
      if (draft) setEmail(draft);
    } catch {
      // no storage: start empty
    }
  }, []);

  const emailProblem = !email.trim()
    ? t.errors.emailRequired
    : isEmail(email)
      ? null
      : t.errors.emailInvalid;
  // only "is there one": the rules a password must meet are the server's to
  // judge, and they may have changed since the account was created
  const passwordProblem = password ? null : t.errors.passwordRequired;

  const changeEmail = (value: string) => {
    setEmail(value);
    setNotice(false);
    try {
      sessionStorage.setItem(DRAFT_KEY, value.trim());
    } catch {
      // the draft is a convenience only
    }
  };

  const submit = (event: React.FormEvent) => {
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
    // TODO: sign in through the backend here, then send the visitor on or
    // show its error. Until then, say plainly that signing in is not live.
    setNotice(true);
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
              setNotice(false);
            }}
            onBlur={() => setTouched((state) => ({ ...state, password: true }))}
            error={showPassword ? passwordProblem : null}
            inputRef={passwordInput}
            aside={
              <a href="#" className="auth-text-link text-[13.5px]">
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
          <input type="checkbox" name="remember" />
          {t.remember}
        </label>

        <div aria-hidden className="auth-spring" />

        {attempted && (emailProblem || passwordProblem) && (
          <p role="alert" className="field-error mt-6">
            <Alert size={16} strokeWidth={2.2} />
            <span>{t.errors.summary}</span>
          </p>
        )}

        {notice && (
          <div role="status" className="auth-notice mt-6">
            <Info size={20} strokeWidth={2} />
            <p>
              <strong>{t.notice.title}</strong>
              {t.notice.body}
            </p>
          </div>
        )}

        <button type="submit" className="btn btn-sun mt-6 h-[54px] w-full text-[16px]">
          {t.submit}
          <ArrowRight size={18} />
        </button>
      </form>
    </div>
  );
}
