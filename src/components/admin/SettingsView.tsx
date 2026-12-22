"use client";

import { useId, useState } from "react";
import { api, forgetAccount } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import type { DataCounts, Settings, TeamDigestStatus, TeamEmails, WeeklyStatus } from "@/platform/core/types";
import { dateTime, longDate } from "@/platform/format";
import { AREAS, MARKETS } from "@/platform/core/markets";
import { BASE_PATH, IS_DEMO } from "@/platform/mode";
import Field from "../Field";
import { LoadProblem, Loading, SelectField, Submit, TextArea } from "../platform/ui";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
import {
  ConfirmDelete,
  errorMessage,
  euros,
  Failure,
  fieldMessage,
  fieldsOf,
  fromCents,
  Head,
  toCents,
  type AdminView,
} from "./common";

const SECTIONS = [
  ["standard", "Standard waves"],
  ["markets", "Prices per market"],
  ["free", "Free waves"],
  ["meetings", "Meetings"],
  ["notifications", "Emails"],
  ["clear", "Clear all data"],
] as const;

// "Clear all data" sits below the form (it is not a setting): its own id
const CLEAR_ID = "pf-clear-data";

const COUNT_LABELS: [keyof DataCounts, string, string][] = [
  ["clients", "client account", "client accounts"],
  ["groups", "client group", "client groups"],
  ["bookings", "booking", "bookings"],
  ["questions", "question", "questions"],
  ["requests", "access request", "access requests"],
  ["waveRequests", "wave request", "wave requests"],
  ["meetings", "meeting", "meetings"],
  ["notifications", "notification", "notifications"],
  ["emails", "email", "emails"],
];

/**
 * Where the weekly email to clients stands, and a preview of this week's,
 * sent to the admin's own address (not to clients, and with no Bcc copy).
 */
function WeeklyEmail() {
  const status = useLoad<WeeklyStatus>("GET /admin/weekly");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const data = status.data;

  const preview = async () => {
    setBusy(true);
    setMessage(null);
    setFailure(null);
    try {
      const { to } = await api<{ to: string }>("POST /admin/weekly/preview");
      setMessage(`This week's email has been sent to ${to}. It is on the Emails page too.`);
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-[16px] bg-cream p-4">
      <p className="pf-label">The weekly email now</p>
      {data ? (
        <p className="pf-small mt-1.5">
          It would list {data.waves} {data.waves === 1 ? "wave" : "waves"} and go to {data.recipients}{" "}
          {data.recipients === 1 ? "client" : "clients"}.{" "}
          {data.lastSentOn
            ? `Last run on ${longDate(data.lastSentOn, "en")}: sent to ${data.lastCount} ${data.lastCount === 1 ? "client" : "clients"}.`
            : "It has not run yet."}
        </p>
      ) : (
        <p className="pf-small pf-muted mt-1.5">{status.error ? errorMessage(status.error) : "Loading…"}</p>
      )}
      <button type="button" className="btn pf-btn-plain pf-btn-sm mt-3" disabled={busy} onClick={preview}>
        {busy && <span className="pf-spinner" />}
        Send me a preview
      </button>
      {message && (
        <p className="pf-small mt-2" role="status">
          {message}
        </p>
      )}
      <Failure message={failure} />
    </div>
  );
}

const TEAM_EMAILS: [TeamEmails, string][] = [
  ["weekdays", "Once an hour, 9:00–18:00 Brussels time, Monday to Friday"],
  ["everyDay", "Once an hour, 9:00–18:00 Brussels time, every day"],
  ["instant", "Straight away: an email for each access request, booking, cancellation, wave request and meeting"],
  ["off", "Never: the dashboard only"],
];

/**
 * Where the team's hourly notification email stands, and a preview of it as
 * it would go now, sent to the admin's own address.
 */
function TeamDigest() {
  const status = useLoad<TeamDigestStatus>("GET /admin/team-digest");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const data = status.data;
  const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

  const preview = async () => {
    setBusy(true);
    setMessage(null);
    setFailure(null);
    try {
      const { to, count } = await api<{ to: string; count: number }>("POST /admin/team-digest/preview");
      setMessage(
        count
          ? `The email as it would go now has been sent to ${to}. It is on the Emails page too.`
          : "Every notification has been read, so there is nothing to send.",
      );
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-[16px] bg-cream p-4">
      <p className="pf-label">The notification email now</p>
      {data ? (
        <p className="pf-small mt-1.5">
          {plural(data.unread, "notification is", "notifications are")} unread on the dashboard,{" "}
          {data.fresh} of them new since the last email.{" "}
          {data.lastSentAt
            ? `It last went on ${dateTime(data.lastSentAt, "en")}, with ${plural(data.lastCount, "new notification", "new notifications")}.`
            : "It has not gone yet."}{" "}
          {data.mode === "weekdays" || data.mode === "everyDay"
            ? `It goes to ${data.recipients.join(", ") || "nobody"}.`
            : ""}
        </p>
      ) : (
        <p className="pf-small pf-muted mt-1.5">{status.error ? errorMessage(status.error) : "Loading…"}</p>
      )}
      <button type="button" className="btn pf-btn-plain pf-btn-sm mt-3" disabled={busy} onClick={preview}>
        {busy && <span className="pf-spinner" />}
        Send me a preview
      </button>
      {message && (
        <p className="pf-small mt-2" role="status">
          {message}
        </p>
      )}
      <Failure message={failure} />
    </div>
  );
}

/**
 * Empties the platform after testing: every client account and group,
 * booking, request, meeting, notification and email (and the waves, if
 * ticked). The admin accounts and the settings stay, and the client accounts
 * with their groups too if ticked. The admin types DELETE.
 */
function ClearAllData({ onCleared }: { onCleared: (message: string) => void }) {
  const counts = useLoad<DataCounts>("GET /admin/data");
  const id = useId();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [waves, setWaves] = useState(false);
  const [keepAccounts, setKeepAccounts] = useState(false);
  const data = counts.data;
  const total = data ? COUNT_LABELS.reduce((sum, [key]) => sum + data[key], 0) : 0;

  return (
    <section className="pf-card pf-danger-zone mt-10" id={CLEAR_ID} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="pf-h2">
        Clear all data
      </h2>
      <p className="pf-small pf-muted mt-1">
        For starting fresh after testing: deletes every client account and group, every booking with its questions,
        and every access request, wave request, meeting, notification and email. The admin accounts and these settings
        stay, and you can choose to keep the client accounts too. No one is emailed, and it cannot be undone.
      </p>
      {data && (
        <ul className="pf-gone mt-4">
          {COUNT_LABELS.map(([key, one, many]) => (
            <li key={key}>
              {/* the label and its note are one piece of text, so they wrap together */}
              <strong>{data[key]}</strong>{" "}
              <span>
                {data[key] === 1 ? one : many}
                {(key === "clients" || key === "groups") && <span className="pf-muted"> (unless you keep them)</span>}
              </span>
            </li>
          ))}
          <li>
            <strong>{data.waves}</strong>{" "}
            <span>
              {data.waves === 1 ? "wave" : "waves"} <span className="pf-muted">(kept, unless you tick it)</span>
            </span>
          </li>
        </ul>
      )}
      <button
        type="button"
        className="btn pf-btn-danger pf-btn mt-5"
        disabled={!data || (total === 0 && data.waves === 0)}
        onClick={() => {
          setWord("");
          setWaves(false);
          setKeepAccounts(false);
          setOpen(true);
        }}
      >
        Clear all data…
      </button>

      <ConfirmDelete
        open={open}
        onClose={() => setOpen(false)}
        title="Clear all data?"
        confirm="Clear all data"
        disabled={word.trim() !== "DELETE"}
        onConfirm={async () => {
          const kept = data?.clients ?? 0;
          const result = await api<{ deleted: DataCounts }>("POST /admin/data/clear", {
            confirm: word.trim(),
            waves,
            keepAccounts,
          });
          setOpen(false);
          const gone = result.deleted;
          const of = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
          onCleared(
            `All data is cleared: ${[
              ...(keepAccounts ? [] : [of(gone.clients, "client account", "client accounts")]),
              of(gone.bookings, "booking", "bookings"),
              of(gone.requests, "request", "requests"),
              of(gone.emails, "email", "emails"),
              ...(waves ? [of(gone.waves, "wave", "waves")] : []),
            ].join(", ")}.${keepAccounts ? ` The ${of(kept, "client account is", "client accounts are")} kept.` : ""}`,
          );
          await counts.reload();
        }}
      >
        <p className="pf-muted">
          Everything listed on the page goes for good. The admin accounts and the settings stay. Use this to clear test
          data before the platform is used for real.
        </p>
        <label className="pf-check mt-4">
          <input
            type="checkbox"
            checked={keepAccounts}
            onChange={(event) => setKeepAccounts(event.target.checked)}
          />
          Keep the client accounts and their groups (they can still log in)
        </label>
        <label className="pf-check mt-2">
          <input type="checkbox" checked={waves} onChange={(event) => setWaves(event.target.checked)} />
          Also delete the waves (the whole schedule)
        </label>
        <div className="mt-4">
          <Field
            id={`${id}-word`}
            name="confirm"
            label="Type DELETE to confirm"
            autoComplete="off"
            value={word}
            onChange={(event) => setWord(event.target.value)}
            // Enter here must not submit the settings form around it
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
          />
        </div>
      </ConfirmDelete>
    </section>
  );
}

function SettingsForm({
  initial,
  onSaved,
  after,
}: {
  initial: Settings;
  onSaved: (settings: Settings) => void;
  /** below the form's sections, e.g. "Start over" */
  after?: React.ReactNode;
}) {
  const id = useId();
  const section = (key: (typeof SECTIONS)[number][0]) => (key === "clear" ? CLEAR_ID : `${id}-${key}`);
  const [base, setBase] = useState(fromCents(initial.basePriceCents));
  const [included, setIncluded] = useState(String(initial.includedQuestions));
  const [extra, setExtra] = useState(fromCents(initial.extraPriceCents));
  const [freeQuestions, setFreeQuestions] = useState(String(initial.freeQuestions));
  // each market's base price as typed ("530.00"); empty = the general base price
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initial.marketPrices).map(([code, cents]) => [code, fromCents(cents)])),
  );
  const [sample, setSample] = useState(String(initial.sampleSize));
  const [notify, setNotify] = useState(initial.notifyEmails);
  const [teamEmails, setTeamEmails] = useState(initial.teamEmails);
  const [bcc, setBcc] = useState(initial.bccEmail);
  const [weekly, setWeekly] = useState(initial.weeklyEmail);
  const [link, setLink] = useState(initial.meetingLink);
  const [days, setDays] = useState(() => new Set(initial.meetingDays.split(",").filter(Boolean)));
  const [hours, setHours] = useState(initial.meetingHours);
  const [minutes, setMinutes] = useState(String(initial.meetingMinutes));
  const [notice, setNotice] = useState(String(initial.meetingNoticeHours));
  const [weeks, setWeeks] = useState(String(initial.meetingWeeksAhead));
  const [closed, setClosed] = useState(initial.meetingClosedDates);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const basePriceCents = toCents(base);
    const extraPriceCents = toCents(extra);
    const marketPrices: Record<string, number> = {};
    const wrong: Record<string, string> = {};
    for (const [code, typed] of Object.entries(prices)) {
      if (!typed.trim()) continue;
      const cents = toCents(typed);
      if (cents === null) wrong[`marketPrices.${code}`] = "amount";
      else marketPrices[code] = cents;
    }
    if (basePriceCents === null || extraPriceCents === null || Object.keys(wrong).length) {
      setFields({
        ...(basePriceCents === null && { basePriceCents: "amount" }),
        ...(extraPriceCents === null && { extraPriceCents: "amount" }),
        ...wrong,
      });
      setFailure("Please check the highlighted fields.");
      return;
    }
    setBusy(true);
    setFailure(null);
    setFields({});
    try {
      onSaved(
        await api<Settings>("POST /admin/settings", {
          basePriceCents,
          includedQuestions: included,
          extraPriceCents,
          freeQuestions,
          marketPrices,
          sampleSize: sample,
          notifyEmails: notify,
          teamEmails,
          bccEmail: bcc,
          weeklyEmail: weekly,
          meetingLink: link,
          meetingDays: [...days].sort().join(","),
          meetingHours: hours,
          meetingMinutes: minutes,
          meetingNoticeHours: notice,
          meetingWeeksAhead: weeks,
          meetingClosedDates: closed,
        }),
      );
    } catch (error) {
      setFields(fieldsOf(error));
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  // what the form holds, to tell whether anything changed since it was saved
  const snapshot = JSON.stringify([
    base,
    included,
    extra,
    freeQuestions,
    Object.entries(prices)
      .filter(([, typed]) => typed.trim())
      .sort(),
    sample,
    notify,
    teamEmails,
    bcc,
    weekly,
    link,
    [...days].sort(),
    hours,
    minutes,
    notice,
    weeks,
    closed,
  ]);
  const [saved] = useState(snapshot);
  const changed = snapshot !== saved;

  const example = (() => {
    const b = toCents(base);
    const e = toCents(extra);
    const n = Number(included);
    if (b === null || e === null || !Number.isInteger(n)) return null;
    return `Example: a group sending ${n + 2} questions pays ${euros(b)} + 2 × ${euros(e)} = ${euros(b + 2 * e)}.`;
  })();

  return (
    <form noValidate onSubmit={save} className="pf-compact pf-settings">
      <div className="pf-stack min-w-0">
        <section className="pf-card" id={section("standard")}>
          <h2 className="pf-h2">Standard waves</h2>
          <p className="pf-small pf-muted mt-1">
            The price per market and per client group. Colleagues in one group share it: the base price is charged once per wave.
          </p>
          <div className="pf-form-grid mt-5" data-cols="2">
            <Field
              id={`${id}-base`}
              name="base"
              label="Base price (€, excl. VAT)"
              hint="For markets without a price of their own below."
              inputMode="decimal"
              value={base}
              onChange={(event) => setBase(event.target.value)}
              error={fieldMessage(fields.basePriceCents)}
            />
            <Field
              id={`${id}-included`}
              name="included"
              label="Questions included in the base price"
              inputMode="numeric"
              value={included}
              onChange={(event) => setIncluded(event.target.value)}
              error={fieldMessage(fields.includedQuestions)}
            />
            <Field
              id={`${id}-extra`}
              name="extra"
              label="Each additional question (€)"
              inputMode="decimal"
              value={extra}
              onChange={(event) => setExtra(event.target.value)}
              error={fieldMessage(fields.extraPriceCents)}
            />
            <Field
              id={`${id}-sample`}
              name="sample"
              label="Interviews per wave (completes)"
              inputMode="numeric"
              value={sample}
              onChange={(event) => setSample(event.target.value)}
              error={fieldMessage(fields.sampleSize)}
            />
          </div>
          {example && <p className="pf-small mt-4 font-semibold">{example}</p>}
        </section>

        <section className="pf-card" id={section("markets")}>
          <h2 className="pf-h2">Prices per market</h2>
          <p className="pf-small pf-muted mt-1">
            Each market&rsquo;s base price for standard waves, in euros excluding VAT. A market left empty costs the base price
            above{toCents(base) !== null ? ` (${euros(toCents(base)!)})` : ""}. Additional questions cost the same in every market.
            New waves take these prices; a wave already made keeps its own.
          </p>
          {AREAS.map((area) => (
            <fieldset key={area.id} className="mt-6">
              <legend className="field-label mb-3">{area.name}</legend>
              <div className="pf-form-grid" data-cols="4">
                {MARKETS.filter((market) => market.region === area.id).map((market) => (
                  <Field
                    key={market.code}
                    id={`${id}-price-${market.code}`}
                    name={`price-${market.code}`}
                    label={market.name}
                    inputMode="decimal"
                    placeholder={base}
                    value={prices[market.code] ?? ""}
                    onChange={(event) => setPrices((current) => ({ ...current, [market.code]: event.target.value }))}
                    error={fieldMessage(fields[`marketPrices.${market.code}`])}
                  />
                ))}
              </div>
            </fieldset>
          ))}
        </section>

        <section className="pf-card" id={section("free")}>
          <h2 className="pf-h2">Free waves</h2>
          <p className="pf-small pf-muted mt-1">
            A group&rsquo;s first questions in a free wave cost nothing. Each question after those costs the additional-question
            price above.
          </p>
          <div className="pf-form-grid mt-5" data-cols="2">
            <Field
              id={`${id}-free`}
              name="freeQuestions"
              label="Free questions per group"
              inputMode="numeric"
              value={freeQuestions}
              onChange={(event) => setFreeQuestions(event.target.value)}
              error={fieldMessage(fields.freeQuestions)}
            />
          </div>
        </section>

        <section className="pf-card" id={section("meetings")}>
          <h2 className="pf-h2">Meetings</h2>
          <p className="pf-small pf-muted mt-1">
            How visitors book a meeting on the “Book a meeting” page.
          </p>
          <div className="mt-5">
            <Field
              id={`${id}-link`}
              name="meetingLink"
              label="Booking page"
              inputMode="url"
              placeholder="https://cal.com/your-name/30min"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              error={fieldMessage(fields.meetingLink)}
              hint="A Cal.com page is shown inside the “Book a meeting” page; visitors book there, and Cal.com sends the confirmation and the Teams link. Leave empty to use the calendar below instead."
            />
          </div>
          <h3 className="mt-8 text-[15px] font-bold">Our own calendar</h3>
          <p className="pf-small pf-muted mt-1">
            {link.trim()
              ? "Not used while there is a booking page above."
              : "When visitors can book a meeting. Times are Central European Time. With no days ticked, visitors write when suits them instead and you agree a time by email."}
          </p>
          <fieldset className="mt-5">
            <legend className="field-label">Days</legend>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {WEEKDAYS.map((label, index) => {
                const day = String(index + 1);
                return (
                  <label key={day} className="pf-market">
                    <input
                      type="checkbox"
                      checked={days.has(day)}
                      onChange={(event) => {
                        const next = new Set(days);
                        if (event.target.checked) next.add(day);
                        else next.delete(day);
                        setDays(next);
                      }}
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="pf-form-grid mt-5" data-cols="2">
            <div className="pf-span-all">
              <Field
                id={`${id}-hours`}
                name="hours"
                label="Hours"
                value={hours}
                onChange={(event) => setHours(event.target.value)}
                error={fieldMessage(fields.meetingHours)}
                hint="One or more ranges, e.g. 09:00-12:00, 13:00-17:00"
              />
            </div>
            <SelectField
              id={`${id}-minutes`}
              label="Meeting length"
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
            >
              {[15, 20, 30, 45, 60, 90].map((value) => (
                <option key={value} value={value}>
                  {value} minutes
                </option>
              ))}
            </SelectField>
            <Field
              id={`${id}-notice`}
              name="notice"
              label="Earliest booking, in hours from now"
              inputMode="numeric"
              value={notice}
              onChange={(event) => setNotice(event.target.value)}
              error={fieldMessage(fields.meetingNoticeHours)}
            />
            <Field
              id={`${id}-weeks`}
              name="weeks"
              label="Bookable weeks ahead"
              inputMode="numeric"
              value={weeks}
              onChange={(event) => setWeeks(event.target.value)}
              error={fieldMessage(fields.meetingWeeksAhead)}
            />
            <div className="pf-span-all">
              <TextArea
                id={`${id}-closed`}
                label="Closed days"
                optional="optional"
                hint="Holidays and other days without meetings, e.g. 2026-12-24, 2026-12-25"
                rows={2}
                value={closed}
                onChange={(event) => setClosed(event.target.value)}
                error={fieldMessage(fields.meetingClosedDates)}
              />
            </div>
          </div>
        </section>

        <section className="pf-card" id={section("notifications")}>
          <h2 className="pf-h2">Emails</h2>
          <div className="mt-5 grid gap-5">
            <Field
              id={`${id}-notify`}
              name="notify"
              label="Email the team's notifications to"
              placeholder="Every admin"
              value={notify}
              onChange={(event) => setNotify(event.target.value)}
              error={fieldMessage(fields.notifyEmails)}
              hint="Email addresses separated by commas. Leave empty to email every admin."
            />
            <SelectField
              id={`${id}-team-emails`}
              label="When"
              value={teamEmails}
              onChange={(event) => setTeamEmails(event.target.value as TeamEmails)}
              error={fieldMessage(fields.teamEmails)}
              hint={
                teamEmails === "weekdays" || teamEmails === "everyDay"
                  ? "On the hour, one email listing every notification not read yet on the dashboard (requests, bookings, questions added, changed or removed, meetings), only when something new has come in since the last one."
                  : teamEmails === "instant"
                    ? "As before December 18, 2026: one email for each, at any time of day. Questions added or changed are not emailed."
                    : "No emails to the team: the notifications are on the dashboard."
              }
            >
              {TEAM_EMAILS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>
            <TeamDigest />
            <Field
              id={`${id}-bcc`}
              name="bcc"
              type="email"
              label="Send a blind copy (Bcc) of every email to clients to"
              placeholder="No copies"
              value={bcc}
              onChange={(event) => setBcc(event.target.value)}
              error={fieldMessage(fields.bccEmail)}
              hint="One address. Emails with a link that signs the client in (account activation, password reset) are never copied, so that nobody else can use the link. Leave empty for no copies."
            />
            <div>
              <label className="pf-check">
                <input type="checkbox" checked={weekly} onChange={(event) => setWeekly(event.target.checked)} />
                Every Monday at 10:00 (Brussels time), email clients the waves open for booking this month and next
              </label>
              <p className="field-hint">
                Each client can turn it off on their Account page. It is not sent in a week with no waves to show.
              </p>
            </div>
            <WeeklyEmail />
          </div>
        </section>

        {after}
      </div>

      {/* beside the form on wide screens, and in view while scrolling */}
      <aside className="pf-settings-side">
        <div className="pf-card">
          <nav aria-label="Settings sections" className="pf-settings-nav">
            <p className="pf-label mb-2">On this page</p>
            <ul>
              {SECTIONS.map(([key, label]) => (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById(section(key))?.scrollIntoView({ behavior: "smooth", block: "start" })
                    }
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
            <hr className="pf-rule" />
          </nav>
          <p className="pf-small pf-muted">These are the defaults for new waves. Existing waves keep their own terms.</p>
          {changed && (
            <p className="pf-chip mt-4" data-tone="sun" role="status">
              <span className="pf-dot" />
              Unsaved changes
            </p>
          )}
          <Failure message={failure} />
          <Submit busy={busy} className="btn btn-sun pf-btn mt-4 w-full">
            Save settings
          </Submit>
        </div>
      </aside>
    </form>
  );
}

/**
 * Only where the platform runs in the browser (GitHub Pages): puts this
 * browser's data back as it was on the first visit.
 */
function StartOver() {
  const [busy, setBusy] = useState(false);
  if (!IS_DEMO) return null;

  const startOver = async () => {
    if (!window.confirm("Put back the original clients, waves, bookings and emails? Everything changed since is lost.")) {
      return;
    }
    setBusy(true);
    const { demoReset } = await import("@/platform/demo/runtime");
    await demoReset();
    forgetAccount();
    window.location.assign(`${BASE_PATH}/login/`);
  };

  return (
    <section className="pf-card mt-10">
      <h2 className="pf-h2">Start over</h2>
      <p className="pf-small pf-muted mt-1">
        Puts back the original clients, waves, bookings and emails, as on the first visit. You will need to log in again.
      </p>
      <button type="button" className="btn pf-btn-plain pf-btn mt-5" onClick={startOver} disabled={busy}>
        Start over
      </button>
    </section>
  );
}

export default function SettingsView({ toast, refreshCounts }: AdminView) {
  const state = useLoad<Settings>("GET /admin/settings");

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  return (
    <>
      <Head title="Settings" lede="Prices, meeting availability and notifications." />
      <SettingsForm
        key={JSON.stringify(state.data)}
        initial={state.data}
        onSaved={(saved) => {
          state.setData(saved);
          toast("Settings saved.");
        }}
        after={
          <>
            <ClearAllData
              onCleared={(message) => {
                toast(message);
                refreshCounts();
              }}
            />
            <StartOver />
          </>
        }
      />
    </>
  );
}
