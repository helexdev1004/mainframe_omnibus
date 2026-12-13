"use client";

import { useState } from "react";
import { fill } from "@/i18n/fill";
import type { Dictionary } from "@/i18n";
import { api, forgetAccount } from "@/platform/client/api";
import type { AdminEmail } from "@/platform/core/types";
import { dateTime } from "@/platform/format";
import { IS_DEMO } from "@/platform/mode";
import { Mail, Refresh } from "./icons";
import { Dialog, Loading } from "./ui";

/** Text with its web addresses turned into links. */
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
 * The strip at the bottom of the demo site. It says plainly that this is a
 * demonstration – what is entered stays in this browser and no email is
 * sent – and gives access to the "mailbox" where the emails the platform
 * would have sent can be read, so that the links in them can be followed.
 *
 * On a server build it renders nothing.
 */
export default function DemoBar({
  t,
  closeLabel,
}: {
  t: Dictionary["demo"];
  closeLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [emails, setEmails] = useState<AdminEmail[] | null>(null);

  if (!IS_DEMO) return null;

  const openMailbox = async () => {
    setOpen(true);
    setEmails(null);
    try {
      setEmails((await api<{ emails: AdminEmail[] }>("GET /demo/emails")).emails);
    } catch {
      setEmails([]);
    }
  };

  const reset = async () => {
    if (!window.confirm(t.resetConfirm)) return;
    const { demoReset } = await import("@/platform/demo/runtime");
    await demoReset();
    forgetAccount();
    window.location.reload();
  };

  // read when an email is shown, which only happens in the browser
  const when = (moment: string) => dateTime(moment, document.documentElement.lang || "en");

  return (
    <aside className="pf-demo" aria-label="Demo">
      <div className="pf-demo-in">
        <span className="pf-top-label">Demo</span>
        <p className="pf-demo-text">{t.bar}</p>
        <div className="pf-demo-actions">
          <button type="button" className="pf-demo-btn" onClick={openMailbox} aria-label={t.mailbox} title={t.mailbox}>
            <Mail size={15} />
            <span className="pf-demo-btn-label">{t.mailbox}</span>
          </button>
          <button type="button" className="pf-demo-btn" onClick={reset} aria-label={t.reset} title={t.reset}>
            <Refresh size={14} />
            <span className="pf-demo-btn-label">{t.reset}</span>
          </button>
        </div>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title={t.mailbox} closeLabel={closeLabel} wide>
        <p className="pf-muted pf-small mb-5">{t.mailboxIntro}</p>
        {emails === null && <Loading label="" />}
        {emails?.length === 0 && <p className="pf-empty">{t.mailboxEmpty}</p>}
        {emails?.map((email, index) => (
          <details key={email.id} className="pf-mail" open={index === 0}>
            <summary>
              <span className="pf-mail-subject">{email.subject}</span>
              <span className="pf-mail-meta">
                {fill(t.to, { email: email.to })} · {when(email.at)}
              </span>
            </summary>
            <div className="pf-mail-body">
              <Linked text={email.body} />
            </div>
          </details>
        ))}
      </Dialog>
    </aside>
  );
}
