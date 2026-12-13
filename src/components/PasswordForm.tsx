"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { isEmail } from "@/lib/validation";
import { api, ApiProblem, fieldText, problemText, rememberAccount } from "@/platform/client/api";
import type { Me } from "@/platform/core/types";
import { BASE_PATH } from "@/platform/mode";
import Field from "./Field";
import { Alert, ArrowRight, Check, Eye, EyeOff } from "./Icons";
import { Mail } from "./platform/icons";

/* ------------------------------------------------------------------ */
/* The password page's card. What it shows depends on the address:     */
/*                                                                     */
/* · no ?token      – "forgot password": asks for an email address and */
/*                    has a reset link sent to it;                     */
/* · ?token=<secret> – the link from an email (account activation, or  */
/*                    password reset): asks for a new password, then   */
/*                    logs the visitor in.                             */
/* ------------------------------------------------------------------ */

type Copy = Dictionary["password"];
type Shared = {
  t: Copy;
  login: Dictionary["login"];
  errors: Dictionary["errors"];
  loginHref: string;
  portalHref: string;
};

const MIN_PASSWORD = 10;

/** The token in the address, "" when there is none, null until it has been read. */
export function useToken() {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") ?? "");
  }, []);
  return token;
}

/** The page's headline and introduction, which differ for the two uses of the page. */
export function ByToken({ withToken, without }: { withToken: string; without: string }) {
  const token = useToken();
  // until the address is read, hold the place without showing either
  if (token === null) return <span className="invisible">{without}</span>;
  return <>{token ? withToken : without}</>;
}

function Failure({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="field-error mt-6">
      <Alert size={16} strokeWidth={2.2} />
      <span>{message}</span>
    </p>
  );
}

/* ---- asking for a link ---- */
function Forgot({ t, login, errors, loginHref }: Shared) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (sentTo) done.current?.focus();
  }, [sentTo]);

  const problem = !email.trim()
    ? login.errors.emailRequired
    : isEmail(email)
      ? null
      : login.errors.emailInvalid;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (problem) {
      input.current?.focus();
      return;
    }
    setBusy(true);
    setFailure(null);
    try {
      await api("POST /auth/password/forgot", { email: email.trim() });
      setSentTo(email.trim());
    } catch (error) {
      setFailure(problemText(errors, error));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <div className="auth-panel auth-success" role="status">
        <span aria-hidden className="auth-success-badge">
          <Mail size={30} strokeWidth={2} />
        </span>
        <h2 ref={done} tabIndex={-1} className="display auth-success-title">
          {t.forgot.sentTitle}
        </h2>
        <p className="auth-success-body">{fill(t.forgot.sentBody, { email: sentTo })}</p>
        <a href={loginHref} className="btn btn-sun mt-8 h-[54px] w-full text-[16px]">
          {t.forgot.back}
          <ArrowRight size={18} />
        </a>
      </div>
    );
  }

  return (
    <form className="auth-panel" noValidate onSubmit={submit} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-[22px] font-bold tracking-[-0.015em]">
        {t.forgot.formTitle}
      </h2>
      <div className="mt-6">
        <Field
          id={`${id}-email`}
          name="email"
          label={login.fields.email}
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          required
          placeholder={login.emailPlaceholder}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={() => setTouched(true)}
          error={touched ? problem : null}
          ok={touched && !problem}
          inputRef={input}
        />
      </div>
      <div aria-hidden className="auth-spring" />
      <Failure message={failure} />
      <button type="submit" disabled={busy} className="btn btn-sun mt-6 h-[54px] w-full text-[16px]">
        {busy && <span className="pf-spinner" />}
        {t.forgot.submit}
        {!busy && <ArrowRight size={18} />}
      </button>
      <p className="mt-5 text-center text-[14.5px]">
        <a href={loginHref} className="auth-text-link">
          {t.forgot.back}
        </a>
      </p>
    </form>
  );
}

/* ---- choosing a password from a link ---- */
type TokenInfo = { kind: "invite" | "reset"; email: string; firstName: string };

function Choose({ t, login, errors, portalHref, token, onNewLink }: Shared & { token: string; onNewLink: () => void }) {
  const id = useId();
  const [info, setInfo] = useState<TokenInfo | "invalid" | null>(null);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const first = useRef<HTMLInputElement>(null);
  const second = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let current = true;
    api<TokenInfo>("GET /auth/password/token", { token }).then(
      (result) => current && setInfo(result),
      () => current && setInfo("invalid"),
    );
    return () => {
      current = false;
    };
  }, [token]);

  if (info === null) {
    return (
      <div className="auth-panel auth-success" role="status">
        <span className="pf-spinner" />
        <p className="auth-success-body">{t.set.checking}</p>
      </div>
    );
  }

  if (info === "invalid") {
    return (
      <div className="auth-panel auth-success" role="alert">
        <span aria-hidden className="auth-success-badge">
          <Alert size={30} strokeWidth={2} />
        </span>
        <h2 className="display auth-success-title">{t.set.invalidTitle}</h2>
        <p className="auth-success-body">{t.set.invalidBody}</p>
        <button type="button" onClick={onNewLink} className="btn btn-sun mt-8 h-[54px] w-full text-[16px]">
          {t.set.newLink}
          <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  const passwordProblem = !password
    ? errors.field.required
    : password.length < MIN_PASSWORD
      ? errors.field.passwordShort
      : null;
  const repeatProblem = !repeat
    ? errors.field.required
    : repeat !== password
      ? errors.field.passwordMismatch
      : null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (passwordProblem) {
      first.current?.focus();
      return;
    }
    if (repeatProblem) {
      second.current?.focus();
      return;
    }
    setBusy(true);
    setFailure(null);
    try {
      const { user } = await api<Me>("POST /auth/password/set", { token, password });
      if (!user) throw new Error("no user");
      rememberAccount(user);
      window.location.assign(user.role === "admin" ? `${BASE_PATH}/admin/` : portalHref);
    } catch (error) {
      if (error instanceof ApiProblem && error.code === "tokenInvalid") {
        setInfo("invalid");
        return;
      }
      setFailure(
        (error instanceof ApiProblem && fieldText(errors, error.fields.password)) ||
          problemText(errors, error),
      );
      setBusy(false);
    }
  };

  const toggle = (
    <button
      type="button"
      className="field-toggle"
      aria-label={revealed ? login.hidePassword : login.showPassword}
      aria-pressed={revealed}
      onClick={() => setRevealed((value) => !value)}
    >
      {revealed ? <EyeOff size={20} /> : <Eye size={20} />}
    </button>
  );

  return (
    <form className="auth-panel" noValidate onSubmit={submit} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-[22px] font-bold tracking-[-0.015em]">
        {t.set.formTitle}
      </h2>
      <p className="mt-2 text-[15px] leading-[1.5] text-stone" style={{ overflowWrap: "anywhere" }}>
        {info.kind === "invite"
          ? fill(t.set.introInvite, { name: info.firstName })
          : fill(t.set.introReset, { email: info.email })}
      </p>

      <div className="mt-6 grid gap-y-5">
        {/* lets a password manager file the new password under the right account */}
        <input type="email" name="email" autoComplete="username" value={info.email} readOnly hidden />
        <Field
          id={`${id}-password`}
          name="password"
          label={t.set.password}
          type={revealed ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={200}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={attempted ? passwordProblem : null}
          hint={t.set.hint}
          inputRef={first}
          trailing={toggle}
        />
        <Field
          id={`${id}-repeat`}
          name="repeat"
          label={t.set.repeat}
          type={revealed ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={200}
          required
          value={repeat}
          onChange={(event) => setRepeat(event.target.value)}
          error={attempted ? repeatProblem : null}
          ok={Boolean(repeat) && !repeatProblem && !passwordProblem}
          inputRef={second}
        />
      </div>

      <div aria-hidden className="auth-spring" />
      <Failure message={failure} />
      <button type="submit" disabled={busy} className="btn btn-sun mt-6 h-[54px] w-full text-[16px]">
        {busy ? <span className="pf-spinner" /> : <Check size={18} strokeWidth={2.6} />}
        {t.set.submit}
      </button>
    </form>
  );
}

export default function PasswordForm(props: Shared) {
  const token = useToken();
  // "send me a new link" on a dead link turns the card into the first form
  const [forgot, setForgot] = useState(false);

  return (
    <div className="auth-card">
      {token === null ? (
        <div className="auth-panel auth-success" role="status">
          <span className="pf-spinner" />
        </div>
      ) : token && !forgot ? (
        <Choose {...props} token={token} onNewLink={() => setForgot(true)} />
      ) : (
        <Forgot {...props} />
      )}
    </div>
  );
}
