"use client";

import { fill } from "@/i18n/fill";
import type { Dictionary } from "@/i18n";
import { ArrowRight } from "../Icons";
import { Dialog } from "./ui";

/**
 * What "Book now" shows to a visitor who is not logged in: booking needs an
 * account, so they are sent to log in (and brought back to the wave), or to
 * request access.
 */
export default function BookPrompt({
  wave,
  onClose,
  t,
  closeLabel,
  loginHref,
  registerHref,
}: {
  /** the wave that was asked for; null keeps the dialog closed */
  wave: { id: string; country: string; when: string } | null;
  onClose: () => void;
  t: Dictionary["bookPrompt"];
  closeLabel: string;
  loginHref: string;
  registerHref: string;
}) {
  return (
    <Dialog open={wave !== null} onClose={onClose} title={t.title} closeLabel={closeLabel}>
      {wave && (
        <>
          <p className="pf-muted">{fill(t.body, { country: wave.country, month: wave.when })}</p>
          <div className="pf-dialog-actions">
            <a
              href={`${loginHref}?next=${encodeURIComponent(`wave:${wave.id}`)}`}
              className="btn btn-sun pf-btn"
            >
              {t.login}
              <ArrowRight size={17} />
            </a>
            <a href={registerHref} className="btn btn-outline-ink pf-btn">
              {t.request}
            </a>
          </div>
        </>
      )}
    </Dialog>
  );
}
