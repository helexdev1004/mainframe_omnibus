"use client";

import { useEffect, useState } from "react";
import { ApiProblem } from "@/platform/client/api";
import type { Route } from "@/platform/client/hooks";
import { marketName } from "@/platform/core/markets";
import type { Phase, SessionUser, WaveStatus, WaveType } from "@/platform/core/types";
import { dateTime, money, shortDate } from "@/platform/format";
import Flag from "../Flag";
import { Alert } from "../Icons";
import { Dialog } from "../platform/ui";

// Shared by the admin dashboard's views. The dashboard is in English only.

export type AdminView = {
  /** the admin who is logged in */
  me: SessionUser;
  route: Route;
  toast: (message: string) => void;
  /** asks the frame to refresh the numbers on its tabs */
  refreshCounts: () => void;
};

const EN = "en-GB";
export const day = (value: string) => shortDate(value, EN);
export const moment = (iso: string) => dateTime(iso, EN);
export const euros = (cents: number) => money(cents, "en");
export { marketName };

/** "470", "470.00", "470,5 €" → cents; null when it is not an amount. */
export function toCents(text: string): number | null {
  const clean = text.replace(/[\s€]/g, "").replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

export const fromCents = (cents: number) => (cents / 100).toFixed(2);

const FIELD_MESSAGES: Record<string, string> = {
  required: "Required.",
  tooShort: "Too short.",
  tooLong: "Too long.",
  email: "Enter a valid email address.",
  date: "Enter a date.",
  number: "Enter a whole number.",
  range: "This number is out of range.",
  option: "Choose one of the options.",
  order: "Must come after the date before it.",
  languages: "Use language codes separated by commas, like: de, fr",
  vat: "This does not look like a VAT number or tax ID.",
  name: "Use letters only.",
  amount: "Enter an amount, like 470.00",
  passwordShort: "At least 10 characters, and not the email address.",
  hours: "Write the hours as ranges, like 09:00-12:00, 13:00-17:00",
  link: "Enter a full address starting with https://, like https://cal.com/your-name/30min",
};

/** The message under a field, from the platform's code for what is wrong with it. */
export const fieldMessage = (code?: string | null) =>
  code ? (FIELD_MESSAGES[code] ?? "Check this field.") : null;

const ERROR_MESSAGES: Record<string, string> = {
  calBooking: "This meeting was booked on Cal.com. Change or cancel it in Cal.com, and this page follows.",
  network: "Could not reach the server. Check the connection and try again.",
  invalid: "Please check the highlighted fields.",
  session: "Your session has ended. Please log in again.",
  forbidden: "You do not have permission to do this.",
  notFound: "This no longer exists. Reload the page to see what changed.",
  emailTaken: "There is already an account with this email address.",
  groupInUse: "This group still has users or bookings, so it cannot be deleted.",
  waveBooked:
    "This wave has bookings, so it cannot be deleted. Set its status to Cancelled, or delete its bookings first (each booking card has Delete).",
  ownAccount: "You cannot disable or delete your own account, or remove your own admin rights.",
  userInUse:
    "This person made bookings or wrote questions. Delete those bookings on the wave's page first, delete their whole client group with everything in it, or disable the account instead.",
  lastQuestion: "A booking needs at least one question. Cancel the booking instead.",
  rateLimited: "Too many attempts. Please wait a few minutes.",
  handled: "Someone has already handled this request. Reload the page to see what changed.",
  noOpenWave: "No wave in this market is open for booking any more. Create a new wave for the request instead.",
};

export function errorMessage(error: unknown) {
  const code = error instanceof ApiProblem ? error.code : "unknown";
  return ERROR_MESSAGES[code] ?? "Something went wrong. Please try again.";
}

export const fieldsOf = (error: unknown) => (error instanceof ApiProblem ? error.fields : {});

export function Failure({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="field-error mt-4">
      <Alert size={16} strokeWidth={2.2} />
      <span>{message}</span>
    </p>
  );
}

/**
 * "Delete …?" – asks first, runs the delete, and shows what went wrong if it
 * failed (the dialog then stays open). `onConfirm` closes it on success.
 */
export function ConfirmDelete({
  open,
  title,
  confirm,
  onClose,
  onConfirm,
  disabled = false,
  children,
}: {
  open: boolean;
  title: string;
  /** the red button's label, e.g. "Delete booking" */
  confirm: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  /** e.g. until a word is typed */
  disabled?: boolean;
  children?: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  useEffect(() => {
    if (open) setFailure(null);
  }, [open]);

  const run = async () => {
    setBusy(true);
    setFailure(null);
    try {
      await onConfirm();
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={title} closeLabel="Close">
      {children}
      <Failure message={failure} />
      <div className="pf-dialog-actions">
        <button type="button" className="btn pf-btn-danger pf-btn" disabled={busy || disabled} onClick={run}>
          {confirm}
        </button>
        <button type="button" className="btn pf-btn-plain pf-btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Dialog>
  );
}

/* ---- labels ---- */
export const PHASES: Record<Phase, string> = {
  open: "Open for booking",
  closed: "Questions closed",
  field: "In field",
  processing: "Data processing",
  delivered: "Delivered",
};

export const STATUSES: Record<WaveStatus, string> = {
  published: "Published",
  draft: "Draft",
  cancelled: "Cancelled",
};

export const TYPES: Record<WaveType, string> = { standard: "Standard", free: "Free" };

export function StatusChip({ status }: { status: WaveStatus }) {
  const tone = status === "published" ? "good" : status === "cancelled" ? "bad" : "soft";
  return (
    <span className="pf-chip" data-tone={tone}>
      {STATUSES[status]}
    </span>
  );
}

/** A market with its flag, for tables and headings. */
export function Market({ code, size = 22 }: { code: string; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
      <Flag code={code} size={size} />
      <strong>{marketName(code)}</strong>
    </span>
  );
}

/** A page's dark masthead: a small eyebrow, the title, a line under it, the page's actions. */
export function Head({
  title,
  eyebrow,
  lede,
  children,
}: {
  title: React.ReactNode;
  eyebrow?: string;
  lede?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="pf-head">
      <div>
        {eyebrow && <p className="pf-eyebrow">{eyebrow}</p>}
        <h1 className="pf-title">{title}</h1>
        {lede && <p className="pf-lede">{lede}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}

/* ---- spreadsheets ---- */
const cell = (value: string | number) => {
  let text = String(value);
  // a cell that starts like a formula would be run by the spreadsheet program
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",;\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Downloads rows as a CSV file that Excel opens with the right characters. */
export function downloadCsv(name: string, header: string[], rows: (string | number)[][]) {
  const text = [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿", text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
