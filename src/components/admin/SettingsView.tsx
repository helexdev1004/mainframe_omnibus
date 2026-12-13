"use client";

import { useId, useState } from "react";
import { api } from "@/platform/client/api";
import { useLoad } from "@/platform/client/hooks";
import type { Settings } from "@/platform/core/types";
import Field from "../Field";
import { LoadProblem, Loading, Submit } from "../platform/ui";
import {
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

function SettingsForm({ initial, onSaved }: { initial: Settings; onSaved: (settings: Settings) => void }) {
  const id = useId();
  const [base, setBase] = useState(fromCents(initial.basePriceCents));
  const [included, setIncluded] = useState(String(initial.includedQuestions));
  const [extra, setExtra] = useState(fromCents(initial.extraPriceCents));
  const [freeMax, setFreeMax] = useState(String(initial.freeMaxQuestions));
  const [sample, setSample] = useState(String(initial.sampleSize));
  const [notify, setNotify] = useState(initial.notifyEmails);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const basePriceCents = toCents(base);
    const extraPriceCents = toCents(extra);
    if (basePriceCents === null || extraPriceCents === null) {
      setFields({
        ...(basePriceCents === null && { basePriceCents: "amount" }),
        ...(extraPriceCents === null && { extraPriceCents: "amount" }),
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
          freeMaxQuestions: freeMax,
          sampleSize: sample,
          notifyEmails: notify,
        }),
      );
    } catch (error) {
      setFields(fieldsOf(error));
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const example = (() => {
    const b = toCents(base);
    const e = toCents(extra);
    const n = Number(included);
    if (b === null || e === null || !Number.isInteger(n)) return null;
    return `Example: a group sending ${n + 2} questions pays ${euros(b)} + 2 × ${euros(e)} = ${euros(b + 2 * e)}.`;
  })();

  return (
    <form noValidate onSubmit={save} className="pf-compact pf-stack">
      <section className="pf-card">
        <h2 className="pf-h2">Standard waves</h2>
        <p className="pf-small pf-muted mt-1">
          The price per market and per client group. Colleagues in one group share it: the base price is charged once per wave.
        </p>
        <div className="pf-form-grid mt-5" data-cols="2">
          <Field
            id={`${id}-base`}
            name="base"
            label="Base price (€, excl. VAT)"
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

      <section className="pf-card">
        <h2 className="pf-h2">Free waves</h2>
        <div className="pf-form-grid mt-5" data-cols="2">
          <Field
            id={`${id}-free`}
            name="freeMax"
            label="Most questions per group"
            inputMode="numeric"
            value={freeMax}
            onChange={(event) => setFreeMax(event.target.value)}
            error={fieldMessage(fields.freeMaxQuestions)}
          />
        </div>
      </section>

      <section className="pf-card">
        <h2 className="pf-h2">Notifications</h2>
        <div className="mt-5">
          <Field
            id={`${id}-notify`}
            name="notify"
            label="Email new requests and bookings to"
            placeholder="Every admin"
            value={notify}
            onChange={(event) => setNotify(event.target.value)}
            error={fieldMessage(fields.notifyEmails)}
            hint="Email addresses separated by commas. Leave empty to email every admin."
          />
        </div>
      </section>

      <div>
        <p className="pf-small pf-muted">These are the defaults for new waves. Existing waves keep their own terms.</p>
        <Failure message={failure} />
        <Submit busy={busy} className="btn btn-sun pf-btn mt-4">
          Save settings
        </Submit>
      </div>
    </form>
  );
}

export default function SettingsView({ toast }: AdminView) {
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
      <Head title="Settings" lede="Prices and notifications." />
      <div className="max-w-[820px]">
        <SettingsForm
          key={JSON.stringify(state.data)}
          initial={state.data}
          onSaved={(saved) => {
            state.setData(saved);
            toast("Settings saved.");
          }}
        />
      </div>
    </>
  );
}
