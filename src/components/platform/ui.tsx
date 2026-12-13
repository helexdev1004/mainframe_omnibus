"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Phase, WaveType } from "@/platform/core/types";
import { Alert, Check, Close, Info } from "../Icons";

// Small building blocks shared by the platform's screens.
// Styles: src/app/platform.css.

/* ------------------------------------------------------------------ */
/* Chips                                                               */
/* ------------------------------------------------------------------ */
const PHASE_TONE: Record<Phase, string | undefined> = {
  open: "sun",
  closed: "soft",
  field: "ink",
  processing: "soft",
  delivered: "good",
};

export function PhaseChip({ phase, t }: { phase: Phase; t: Record<Phase, string> }) {
  return (
    <span className="pf-chip" data-tone={PHASE_TONE[phase]}>
      {phase === "open" && <span className="pf-dot" />}
      {t[phase]}
    </span>
  );
}

export function TypeChip({ type, t }: { type: WaveType; t: { free: string; standard: string } }) {
  return (
    <span className="pf-chip" data-tone={type === "standard" ? "ink" : undefined}>
      {type === "free" ? t.free : t.standard}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */
export function Note({
  tone,
  children,
  className = "",
}: {
  tone?: "bad" | "plain";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`pf-note ${className}`} data-tone={tone} role={tone === "bad" ? "alert" : undefined}>
      {tone === "bad" ? <Alert size={19} strokeWidth={2.1} /> : <Info size={19} strokeWidth={2} />}
      <div>{children}</div>
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <div className="pf-loading" role="status">
      <span className="pf-spinner" />
      {label}
    </div>
  );
}

/** Something could not be loaded: says so, and offers to try again. */
export function LoadProblem({
  message,
  retry,
  onRetry,
}: {
  message: string;
  retry: string;
  onRetry: () => void;
}) {
  return (
    <Note tone="bad">
      <p>{message}</p>
      <button type="button" className="pf-text-btn mt-2" onClick={onRetry}>
        {retry}
      </button>
    </Note>
  );
}

/* ------------------------------------------------------------------ */
/* A confirmation that shows for a moment                              */
/* ------------------------------------------------------------------ */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((text: string) => {
    window.clearTimeout(timer.current);
    setMessage(text);
    timer.current = window.setTimeout(() => setMessage(null), 4200);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const toast = message ? (
    <div className="pf-toast" role="status">
      <Check size={18} strokeWidth={2.8} />
      {message}
    </div>
  ) : null;

  return { toast, show };
}

/* ------------------------------------------------------------------ */
/* Dialogs                                                             */
/* ------------------------------------------------------------------ */
export function Dialog({
  open,
  onClose,
  title,
  closeLabel,
  wide,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** accessible name of the close button */
  closeLabel: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="pf-dialog"
      data-wide={wide || undefined}
      onClose={onClose}
      // a click on the backdrop lands on the dialog element itself
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className="pf-dialog-in">
          <div className="pf-dialog-head">
            <h2 className="pf-dialog-title">{title}</h2>
            <button type="button" className="pf-dialog-close" aria-label={closeLabel} onClick={onClose}>
              <Close size={20} />
            </button>
          </div>
          <div className="pf-dialog-body">{children}</div>
        </div>
      )}
    </dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Form fields beyond Field.tsx                                        */
/* ------------------------------------------------------------------ */
function FieldFrame({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  /** the word "optional", shown beside the label */
  optional?: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="field">
      <div className="field-top">
        <label htmlFor={id} className="field-label">
          {label}
          {optional && <span className="field-optional"> · {optional}</span>}
        </label>
      </div>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field-error">
          <Alert size={16} strokeWidth={2.2} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

type Framed = { id: string; label: string; optional?: string; hint?: string; error?: string | null };

const describedBy = ({ id, hint, error }: Framed) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function TextArea({
  id,
  label,
  optional,
  hint,
  error,
  ...area
}: Framed & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "id">) {
  const frame = { id, label, optional, hint, error };
  return (
    <FieldFrame {...frame}>
      <textarea
        {...area}
        id={id}
        className="field-area"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(frame)}
      />
    </FieldFrame>
  );
}

export function SelectField({
  id,
  label,
  optional,
  hint,
  error,
  children,
  ...select
}: Framed & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "id">) {
  const frame = { id, label, optional, hint, error };
  return (
    <FieldFrame {...frame}>
      <select
        {...select}
        id={id}
        className="field-select"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(frame)}
      >
        {children}
      </select>
    </FieldFrame>
  );
}

/** A button that shows it is working, and cannot be pressed twice. */
export function Submit({
  busy,
  className = "btn btn-sun pf-btn",
  children,
  ...button
}: { busy: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="submit" {...button} className={className} disabled={busy || button.disabled}>
      {busy && <span className="pf-spinner" />}
      {children}
    </button>
  );
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
