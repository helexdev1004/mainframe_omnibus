"use client";

import { useLoad } from "@/platform/client/hooks";
import type { AdminEmail } from "@/platform/core/types";
import { IS_DEMO } from "@/platform/mode";
import { LoadProblem, Loading, Note } from "../platform/ui";
import { errorMessage, Head, moment, type AdminView } from "./common";

const STATUS = {
  sent: { label: "Sent", tone: "good" },
  logged: { label: "Not sent", tone: "soft" },
  failed: { label: "Failed", tone: "bad" },
} as const;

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
 * Every email the platform sent, or would have sent. When the platform runs
 * in the browser nothing is sent, so the emails show without a status.
 */
export default function Emails(_: AdminView) {
  const state = useLoad<{ emails: AdminEmail[]; delivering: boolean }>("GET /admin/emails");

  if (!state.data) {
    return state.error ? (
      <LoadProblem message={errorMessage(state.error)} retry="Try again" onRetry={state.reload} />
    ) : (
      <Loading label="Loading…" />
    );
  }

  const { emails, delivering } = state.data;

  return (
    <>
      <Head
        title="Emails"
        lede="What the platform emailed to clients and to the mainframe team: access requests, activation links, booking confirmations."
      />
      {!delivering && !IS_DEMO && (
        <Note className="mb-6">
          No email service is set up (RESEND_API_KEY), so emails are recorded here but not sent.
        </Note>
      )}
      {emails.length ? (
        <div className="pf-card">
          {emails.map((email) => (
            <details key={email.id} className="pf-mail">
              <summary>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="pf-mail-subject">{email.subject}</span>
                  {!IS_DEMO && (
                    <span className="pf-chip" data-tone={STATUS[email.status].tone}>
                      {STATUS[email.status].label}
                    </span>
                  )}
                </span>
                <span className="pf-mail-meta">
                  To {email.to} · {moment(email.at)}
                  {email.error && ` · ${email.error}`}
                </span>
              </summary>
              <div className="pf-mail-body">
                <Linked text={email.body} />
              </div>
            </details>
          ))}
        </div>
      ) : (
        <p className="pf-empty">No emails yet.</p>
      )}
    </>
  );
}
