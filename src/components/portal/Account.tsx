"use client";

import { useId, useState } from "react";
import { LANGUAGES, LOCALES } from "@/i18n/config";
import { api, ApiProblem, fieldText, problemText, rememberAccount } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import type { Me, PortalOverview, SessionUser } from "@/platform/core/types";
import Field from "../Field";
import { Alert } from "../Icons";
import { initials, LoadProblem, Loading, SelectField, Submit } from "../platform/ui";
import type { ViewProps } from "./copy";

const MIN_PASSWORD = 10;

function Failure({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="field-error mt-4">
      <Alert size={16} strokeWidth={2.2} />
      <span>{message}</span>
    </p>
  );
}

function Profile({
  user,
  t,
  onUser,
  toast,
}: {
  user: SessionUser;
  t: ViewProps["t"];
  onUser: (user: SessionUser) => void;
  toast: (message: string) => void;
}) {
  const id = useId();
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [locale, setLocale] = useState(user.locale);
  const [weekly, setWeekly] = useState(user.weeklyEmail);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const copy = t.portal.account;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailure(null);
    setFields({});
    try {
      const { user: saved } = await api<Me>("POST /auth/profile", {
        firstName,
        lastName,
        locale,
        ...(user.role === "client" && { weeklyEmail: weekly }),
      });
      if (saved) {
        rememberAccount(saved);
        onUser(saved);
      }
      toast(copy.saved);
    } catch (error) {
      if (error instanceof ApiProblem) setFields(error.fields);
      setFailure(problemText(t.errors, error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="pf-card" noValidate onSubmit={submit} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="pf-h2">
        {copy.details}
      </h2>
      <div className="pf-form-grid mt-5" data-cols="2">
        <Field
          id={`${id}-first`}
          name="firstName"
          label={copy.firstName}
          autoComplete="given-name"
          maxLength={60}
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          error={fieldText(t.errors, fields.firstName)}
        />
        <Field
          id={`${id}-last`}
          name="lastName"
          label={copy.lastName}
          autoComplete="family-name"
          maxLength={60}
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
          error={fieldText(t.errors, fields.lastName)}
        />
        <div className="pf-span-all">
          <Field
            id={`${id}-email`}
            name="email"
            label={copy.email}
            type="email"
            value={user.email}
            readOnly
            hint={copy.emailHint}
          />
        </div>
        <div className="pf-span-all">
          <SelectField
            id={`${id}-locale`}
            label={copy.language}
            value={locale}
            onChange={(event) => setLocale(event.target.value)}
          >
            {LOCALES.map((code) => (
              <option key={code} value={code}>
                {LANGUAGES[code].label}
              </option>
            ))}
          </SelectField>
        </div>
        {user.role === "client" && (
          <div className="pf-span-all">
            <label className="pf-check">
              <input type="checkbox" checked={weekly} onChange={(event) => setWeekly(event.target.checked)} />
              {copy.weekly}
            </label>
            <p className="field-hint">{copy.weeklyHint}</p>
          </div>
        )}
      </div>
      <Failure message={failure} />
      <Submit busy={busy} className="btn btn-ink pf-btn mt-6">
        {copy.save}
      </Submit>
    </form>
  );
}

function PasswordChange({ t, toast }: { t: ViewProps["t"]; toast: (message: string) => void }) {
  const id = useId();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wrongCurrent, setWrongCurrent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const copy = t.portal.account;

  const currentProblem = !current
    ? t.errors.field.required
    : wrongCurrent
      ? t.errors.passwordWrong
      : null;
  const passwordProblem = !password
    ? t.errors.field.required
    : password.length < MIN_PASSWORD
      ? t.errors.field.passwordShort
      : null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    setFailure(null);
    if (!current) {
      document.getElementById(`${id}-current`)?.focus();
      return;
    }
    if (passwordProblem) {
      document.getElementById(`${id}-new`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await api("POST /auth/password/change", { current, password });
      setCurrent("");
      setPassword("");
      setAttempted(false);
      toast(copy.changed);
    } catch (error) {
      if (error instanceof ApiProblem && error.code === "passwordWrong") {
        setWrongCurrent(true);
        document.getElementById(`${id}-current`)?.focus();
      } else setFailure(problemText(t.errors, error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="pf-card" noValidate onSubmit={submit} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="pf-h2">
        {copy.password}
      </h2>
      <div className="pf-form-grid mt-5" data-cols="2">
        <Field
          id={`${id}-current`}
          name="current"
          label={copy.current}
          type="password"
          autoComplete="current-password"
          maxLength={256}
          value={current}
          onChange={(event) => {
            setCurrent(event.target.value);
            setWrongCurrent(false);
          }}
          error={attempted || wrongCurrent ? currentProblem : null}
        />
        <Field
          id={`${id}-new`}
          name="password"
          label={copy.next}
          type="password"
          autoComplete="new-password"
          maxLength={200}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          hint={copy.hint}
          error={attempted ? passwordProblem : null}
        />
      </div>
      <Failure message={failure} />
      <Submit busy={busy} className="btn btn-ink pf-btn mt-6">
        {copy.change}
      </Submit>
    </form>
  );
}

/** The client's own details, their company, and their password. */
export default function Account({
  t,
  toast,
  user,
  onUser,
}: ViewProps & { user: SessionUser; onUser: (user: SessionUser) => void }) {
  const state = useLoad<PortalOverview>("GET /portal/overview");
  const copy = t.portal.account;

  return (
    <>
      <div className="pf-head">
        <div className="pf-who">
          <span className="pf-initials pf-initials-xl">{initials(`${user.firstName} ${user.lastName}`)}</span>
          <div className="min-w-0">
            <h1 className="pf-title">{copy.title}</h1>
            <p className="pf-lede mt-1.5 break-words">
              {user.firstName} {user.lastName} · {user.email}
            </p>
          </div>
        </div>
      </div>
      <div className="pf-split">
        <div className="pf-primary pf-stack">
          <Profile user={user} t={t} onUser={onUser} toast={toast} />
          <PasswordChange t={t} toast={toast} />
        </div>
        <aside className="pf-side">
          <section className="pf-card" aria-labelledby="pf-company">
            <h2 id="pf-company" className="pf-label">
              {copy.company}
            </h2>
            {state.data ? (
              <>
                <dl className="mt-3 grid gap-3 text-[15px]">
                  <div>
                    <dt className="pf-small pf-muted">{copy.companyName}</dt>
                    <dd className="font-bold">{state.data.team.name}</dd>
                  </div>
                  {state.data.team.vat && (
                    <div>
                      <dt className="pf-small pf-muted">{copy.vat}</dt>
                      <dd className="font-bold">{state.data.team.vat}</dd>
                    </div>
                  )}
                </dl>
                <ul className="pf-people mt-5">
                  {state.data.team.members.map((member) => (
                    <li key={member.id} className="pf-person">
                      <span className="pf-initials">{initials(member.name)}</span>
                      <span className="min-w-0">
                        <span className="pf-person-name block">
                          {member.name}
                          {member.you && (
                            <span className="pf-muted font-semibold"> · {t.portal.overview.you}</span>
                          )}
                        </span>
                        <span className="pf-person-mail block">{member.email}</span>
                      </span>
                      <span />
                    </li>
                  ))}
                </ul>
                <p className="pf-small pf-muted mt-5">{t.portal.overview.teamHint}</p>
              </>
            ) : state.error ? (
              <LoadProblem
                message={problemText(t.errors, state.error)}
                retry={t.common.retry}
                onRetry={state.reload}
              />
            ) : (
              <Loading label={t.common.loading} />
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
