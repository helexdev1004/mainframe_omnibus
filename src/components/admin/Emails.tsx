"use client";

import { useRef, useState } from "react";
import { api } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import type { AdminEmail } from "@/platform/core/types";
import { IS_DEMO } from "@/platform/mode";
import { ChevronDown, Envelope, People, Trash } from "../Icons";
import { Dialog, LoadProblem, Loading, Note } from "../platform/ui";
import { errorMessage, Failure, Head, moment, type AdminView } from "./common";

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

function EmailRow({
  email,
  selected,
  onSelect,
  onDelete,
}: {
  email: AdminEmail;
  selected: boolean;
  onSelect: (selected: boolean) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [plain, setPlain] = useState(!email.designed);
  const team = forTeam(email);
  return (
    <div className="pf-mail-item" data-selected={selected || undefined}>
      <input
        type="checkbox"
        className="pf-mail-pick"
        aria-label={`Select the email “${email.subject}” to ${email.to}`}
        checked={selected}
        onChange={(event) => onSelect(event.target.checked)}
      />
      <details className="pf-mail" onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary>
          <span className="pf-mail-icon" data-team={team || undefined}>
            {team ? <People size={17} /> : <Envelope size={17} />}
          </span>
          <span className="min-w-0">
            <span className="pf-mail-subject">{email.subject}</span>
            <span className="pf-mail-meta">
              To {email.to}
              {email.bcc && ` · Bcc ${email.bcc}`} · {moment(email.at)}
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
            <div className="pf-mail-tools">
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
              <button type="button" className="pf-text-btn pf-text-danger ml-auto" onClick={onDelete}>
                Delete this email
              </button>
            </div>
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
    </div>
  );
}

/** "3 emails", "1 email" */
const emailCount = (count: number) => `${count} ${count === 1 ? "email" : "emails"}`;

/**
 * Every email the platform sent, or would have sent. When the platform runs
 * in the browser nothing is sent, so the emails show without a status.
 */
export default function Emails({ toast }: AdminView) {
  const state = useLoad<{ emails: AdminEmail[]; delivering: boolean }>("GET /admin/emails");
  const [audience, setAudience] = useState<Audience>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  // the emails a delete is waiting to be confirmed for
  const [deleting, setDeleting] = useState<AdminEmail[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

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
  // only what is shown can be selected: a filter never hides a selected email
  const chosen = shown.filter((email) => selected.has(email.id));
  const allChosen = shown.length > 0 && chosen.length === shown.length;

  const pick = (id: string, on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    setFailure(null);
    try {
      const ids = new Set(deleting.map((email) => email.id));
      const { deleted } = await api<{ deleted: number }>("POST /admin/emails/delete", { ids: [...ids] });
      // they leave the list at once; the reload then fetches what is left
      state.setData({ delivering, emails: emails.filter((email) => !ids.has(email.id)) });
      setDeleting(null);
      setSelected(new Set());
      toast(`${emailCount(deleted)} deleted.`);
      void state.reload();
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Head
        title="Emails"
        lede="What the platform emailed to clients and to the Main Frame team: access requests, activation links, booking confirmations. Open one to see it as it was sent."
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
              <div className="pf-mails-bar">
                <label className="pf-mails-all">
                  <input
                    type="checkbox"
                    className="pf-mail-pick"
                    checked={allChosen}
                    ref={(box) => {
                      if (box) box.indeterminate = chosen.length > 0 && !allChosen;
                    }}
                    onChange={(event) =>
                      setSelected(event.target.checked ? new Set(shown.map((email) => email.id)) : new Set())
                    }
                  />
                  {chosen.length ? `Selected: ${chosen.length}` : "Select all shown"}
                </label>
                <button
                  type="button"
                  className="btn pf-btn-danger pf-btn-sm"
                  disabled={!chosen.length}
                  onClick={() => {
                    setFailure(null);
                    setDeleting(chosen);
                  }}
                >
                  <Trash size={15} />
                  {chosen.length ? `Delete ${emailCount(chosen.length)}` : "Delete"}
                </button>
              </div>
              {shown.map((email) => (
                <EmailRow
                  key={email.id}
                  email={email}
                  selected={selected.has(email.id)}
                  onSelect={(on) => pick(email.id, on)}
                  onDelete={() => {
                    setFailure(null);
                    setDeleting([email]);
                  }}
                />
              ))}
            </div>
          ) : (
            <p className="pf-empty">No email matches.</p>
          )}
        </>
      ) : (
        <p className="pf-empty">No emails yet.</p>
      )}

      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={deleting?.length === 1 ? "Delete this email?" : `Delete ${emailCount(deleting?.length ?? 0)}?`}
        closeLabel="Close"
      >
        {deleting?.length === 1 && (
          <p className="font-semibold">
            {deleting[0].subject}
            <span className="pf-small pf-muted block font-normal">To {deleting[0].to}</span>
          </p>
        )}
        <p className="pf-muted mt-3">
          {deleting?.length === 1 ? "It is" : "They are"} removed from this list for good. Emails already sent stay in
          the recipients&rsquo; inboxes, and nothing else changes: requests, accounts and bookings stay as they are.
        </p>
        <Failure message={failure} />
        <div className="pf-dialog-actions">
          <button type="button" className="btn pf-btn-danger pf-btn" disabled={busy} onClick={remove}>
            {deleting?.length === 1 ? "Delete email" : `Delete ${emailCount(deleting?.length ?? 0)}`}
          </button>
          <button type="button" className="btn pf-btn-plain pf-btn" onClick={() => setDeleting(null)}>
            Cancel
          </button>
        </div>
      </Dialog>
    </>
  );
}
