"use client";

import { useRef, useState } from "react";
import { useLoad } from "@/platform/client/hooks";
import type { AdminEmail } from "@/platform/core/types";
import { IS_DEMO } from "@/platform/mode";
import { ChevronDown, Envelope, People } from "../Icons";
import { LoadProblem, Loading, Note } from "../platform/ui";
import { errorMessage, Head, moment, type AdminView } from "./common";

const STATUS = {
  sent: { label: "Sent", tone: "good" },
  logged: { label: "Not sent", tone: "soft" },
  failed: { label: "Failed", tone: "bad" },
} as const;

type Audience = "all" | "clients" | "team";

// the team's own emails have kinds like "team.request"
const forTeam = (email: AdminEmail) => email.kind.startsWith("team.");

/** Text with its web addresses turned into links, e.g. an activation link. */
function Linked({ text }: { text: string }) {
  return (
    <>
      {text.split(/(https?:\/\/[^\s]+)/g).map((part, index) =>
        index % 2 ? (
          <a key={index} href={part}>
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </>
  );
}

/**
 * The designed email exactly as it went out, in a frame of its own. The frame
 * runs no scripts; its links open in a new tab.
 */
function Designed({ id, subject }: { id: string; subject: string }) {
  const state = useLoad<{ html: string }>("GET /admin/emails/design", { id });
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(560);
  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <div className="pf-mail-frame pf-ghost" aria-busy="true" />
    );
  }
  const doc = state.data.html.replace(/<head>/i, '<head><base target="_blank">');
  return (
    <iframe
      ref={frame}
      title={`The email “${subject}”, as it was sent`}
      srcDoc={doc}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      className="pf-mail-frame"
      style={{ height }}
      onLoad={() => {
        const page = frame.current?.contentDocument?.documentElement;
        if (page) setHeight(page.scrollHeight);
      }}
    />
  );
}

function EmailRow({ email }: { email: AdminEmail }) {
  const [open, setOpen] = useState(false);
  const [plain, setPlain] = useState(!email.designed);
  const team = forTeam(email);
  return (
    <details className="pf-mail" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <span className="pf-mail-icon" data-team={team || undefined}>
          {team ? <People size={17} /> : <Envelope size={17} />}
        </span>
        <span className="min-w-0">
          <span className="pf-mail-subject">{email.subject}</span>
          <span className="pf-mail-meta">
            To {email.to} · {moment(email.at)}
            {email.error && ` · ${email.error}`}
          </span>
        </span>
        <span className="pf-mail-side">
          {!IS_DEMO && (
            <span className="pf-chip" data-tone={STATUS[email.status].tone}>
              {STATUS[email.status].label}
            </span>
          )}
          <ChevronDown size={18} className="pf-mail-chevron" />
        </span>
      </summary>
      {open && (
        <div className="pf-mail-open">
          {email.designed && (
            <div className="pf-switch pf-switch-sm" role="group" aria-label="Show the email">
              <button type="button" aria-pressed={!plain} onClick={() => setPlain(false)}>
                As sent
              </button>
              <button type="button" aria-pressed={plain} onClick={() => setPlain(true)}>
                Plain text
              </button>
            </div>
          )}
          {plain ? (
            <div className="pf-mail-body">
              <Linked text={email.body} />
            </div>
          ) : (
            <Designed id={email.id} subject={email.subject} />
          )}
        </div>
      )}
    </details>
  );
}

/**
 * Every email the platform sent, or would have sent. When the platform runs
 * in the browser nothing is sent, so the emails show without a status.
 */
export default function Emails(_: AdminView) {
  const state = useLoad<{ emails: AdminEmail[]; delivering: boolean }>("GET /admin/emails");
  const [audience, setAudience] = useState<Audience>("all");
  const [search, setSearch] = useState("");

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  const { emails, delivering } = state.data;
  const words = search.trim().toLowerCase();
  const shown = emails.filter(
    (email) =>
      (audience === "all" || (audience === "team") === forTeam(email)) &&
      (!words || `${email.subject} ${email.to}`.toLowerCase().includes(words)),
  );
  const failed = emails.filter((email) => email.status === "failed").length;

  return (
    <>
      <Head
        title="Emails"
        lede="What the platform emailed to clients and to the mainframe team: access requests, activation links, booking confirmations. Open one to see it as it was sent."
      />
      {!delivering && !IS_DEMO && (
        <Note className="mb-6">
          No email service is set up (RESEND_API_KEY), so emails are recorded here but not sent.
        </Note>
      )}
      {failed > 0 && !IS_DEMO && (
        <Note tone="bad" className="mb-6">
          {failed === 1 ? "1 email could not be sent." : `${failed} emails could not be sent.`} The reason is
          beside each one, marked Failed.
        </Note>
      )}
      {emails.length ? (
        <>
          <div className="pf-filters pf-compact">
            <div className="pf-switch" role="group" aria-label="Show emails to">
              {(
                [
                  ["all", "All"],
                  ["clients", "Clients"],
                  ["team", "The team"],
                ] as const
              ).map(([key, label]) => (
                <button key={key} type="button" aria-pressed={audience === key} onClick={() => setAudience(key)}>
                  {label}
                </button>
              ))}
            </div>
            <input
              type="search"
              className="field-input pf-compact max-w-[300px]"
              placeholder="Search subject or address"
              aria-label="Search subject or address"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <span className="pf-filters-end pf-muted">Emails shown: {shown.length}</span>
          </div>
          {shown.length ? (
            <div className="pf-card pf-mails">
              {shown.map((email) => (
                <EmailRow key={email.id} email={email} />
              ))}
            </div>
          ) : (
            <p className="pf-empty">No email matches.</p>
          )}
        </>
      ) : (
        <p className="pf-empty">No emails yet.</p>
      )}
    </>
  );
}
