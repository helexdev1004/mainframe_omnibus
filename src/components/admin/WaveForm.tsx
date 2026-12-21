"use client";

import { useId, useState } from "react";
import { api } from "@/platform/client/api";
import { addDays, weekday } from "@/platform/core/dates";
import { MARKETS, marketName } from "@/platform/core/markets";
import type { AdminWaveRequest, Settings, Wave, WaveStatus, WaveType } from "@/platform/core/types";
import Field from "../Field";
import Flag from "../Flag";
import { SelectField, Submit, TextArea } from "../platform/ui";
import { errorMessage, euros, Failure, fieldMessage, fieldsOf, fromCents, toCents } from "./common";

type Form = {
  markets: string[];
  type: WaveType;
  status: WaveStatus;
  questionsDue: string;
  fieldworkStart: string;
  fieldworkEnd: string;
  deliveryDate: string;
  sampleSize: string;
  base: string;
  included: string;
  extra: string;
  max: string;
  languages: string;
  notes: string;
};

/**
 * The price terms a wave of this type starts with, from the settings. A free
 * wave's first questions cost nothing; those after them, the extra price.
 */
function termsFor(type: WaveType, defaults: Settings) {
  return type === "free"
    ? {
        base: "0.00",
        included: String(defaults.freeQuestions),
        extra: fromCents(defaults.extraPriceCents),
        max: "",
      }
    : {
        // empty: each market's own base price (Settings → prices per market)
        base: "",
        included: String(defaults.includedQuestions),
        extra: fromCents(defaults.extraPriceCents),
        max: "",
      };
}

/**
 * Dates for a new wave: fieldwork from the first Monday at least three weeks
 * away, or from the start a client asked for (questions then due a week
 * before, or today if that is sooner).
 */
function suggestedDates(today: string, requestedStart?: string | null) {
  const later = addDays(today, 21);
  const start = requestedStart ?? addDays(later, (8 - weekday(later)) % 7);
  const due = addDays(start, -7);
  return {
    questionsDue: due < today ? today : due,
    fieldworkStart: start,
    fieldworkEnd: addDays(start, 9),
    deliveryDate: addDays(start, 16),
  };
}

/**
 * Creating waves (the same dates and terms in one or more markets at once),
 * or changing one.
 */
export default function WaveForm({
  wave,
  request,
  defaults,
  today,
  onSaved,
  onClose,
}: {
  /** the wave to change; absent to create new ones */
  wave?: Wave;
  /**
   * a client's wave request this wave answers: the form starts from its
   * market, start date and quoted price, the wave is published, and saving
   * approves the request (and can email the client)
   */
  request?: AdminWaveRequest;
  defaults: Settings;
  today: string;
  onSaved: (message: string) => void;
  onClose: () => void;
}) {
  const id = useId();
  const [email, setEmail] = useState(true);
  const [note, setNote] = useState("");
  const [form, setForm] = useState<Form>(() =>
    request
      ? {
          markets: request.market === "other" ? [] : [request.market],
          type: "standard",
          status: "published",
          ...suggestedDates(today, request.startDate),
          sampleSize: String(defaults.sampleSize),
          ...termsFor("standard", defaults),
          ...(request.quote && {
            base: fromCents(request.quote.basePriceCents),
            included: String(request.quote.includedQuestions),
            extra: fromCents(request.quote.extraPriceCents),
          }),
          languages: "",
          notes: "",
        }
      : wave
      ? {
          markets: [wave.market],
          type: wave.type,
          status: wave.status,
          questionsDue: wave.questionsDue,
          fieldworkStart: wave.fieldworkStart,
          fieldworkEnd: wave.fieldworkEnd,
          deliveryDate: wave.deliveryDate,
          sampleSize: String(wave.sampleSize),
          base: fromCents(wave.basePriceCents),
          included: String(wave.includedQuestions),
          extra: fromCents(wave.extraPriceCents),
          max: wave.maxQuestions === null ? "" : String(wave.maxQuestions),
          languages: wave.languages.join(", "),
          notes: wave.notes,
        }
      : {
          markets: [],
          type: "standard",
          status: "published",
          ...suggestedDates(today),
          sampleSize: String(defaults.sampleSize),
          ...termsFor("standard", defaults),
          languages: "",
          notes: "",
        },
  );
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((current) => ({ ...current, [key]: value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFailure(null);
    // new standard waves with no base price: each market's own
    const marketPrice = !wave && form.type === "standard" && form.base.trim() === "";
    const base = marketPrice ? null : toCents(form.base);
    const extra = toCents(form.extra);
    const local: Record<string, string> = {};
    if (base === null && !marketPrice) local.basePriceCents = "amount";
    if (extra === null) local.extraPriceCents = "amount";
    if (!wave && !form.markets.length) local.markets = "required";
    if (Object.keys(local).length) {
      setFields(local);
      setFailure("Please check the highlighted fields.");
      return;
    }
    const body = {
      type: form.type,
      status: form.status,
      questionsDue: form.questionsDue,
      fieldworkStart: form.fieldworkStart,
      fieldworkEnd: form.fieldworkEnd,
      deliveryDate: form.deliveryDate,
      sampleSize: form.sampleSize,
      basePriceCents: base,
      includedQuestions: form.included,
      extraPriceCents: extra,
      maxQuestions: form.max.trim() === "" ? null : form.max,
      notes: form.notes,
    };
    setBusy(true);
    setFields({});
    try {
      if (request) {
        await api("POST /admin/wave-requests/approve", {
          requestId: request.id,
          markets: form.markets,
          ...body,
          email,
          note: email ? note : "",
        });
        onSaved(
          `The wave is created and the request approved.${email ? ` ${request.by.name} has been emailed.` : ""}`,
        );
      } else if (wave) {
        // cancelling a booked wave, or moving its dates, emails the teams that booked it
        const { emailed } = await api<{ emailed: number }>("POST /admin/waves/update", {
          id: wave.id,
          ...body,
          languages: form.languages,
        });
        onSaved(
          emailed
            ? `The wave is saved. ${emailed} ${emailed === 1 ? "person" : "people"} who booked it ${emailed === 1 ? "was" : "were"} emailed.`
            : "The wave is saved.",
        );
      } else {
        const { ids } = await api<{ ids: string[] }>("POST /admin/waves/create", { markets: form.markets, ...body });
        onSaved(`Waves created: ${ids.length}`);
      }
    } catch (error) {
      setFields(fieldsOf(error));
      setFailure(errorMessage(error));
      setBusy(false);
    }
  };

  const dateField = (key: "questionsDue" | "fieldworkStart" | "fieldworkEnd" | "deliveryDate", label: string) => (
    <Field
      id={`${id}-${key}`}
      name={key}
      label={label}
      type="date"
      value={form[key]}
      onChange={(event) => set(key, event.target.value)}
      error={fieldMessage(fields[key])}
    />
  );

  // a request for a market in the list: that market, and no other
  const fixedMarket = request && request.market !== "other" ? request.market : null;

  return (
    <form noValidate onSubmit={save} className="pf-compact grid gap-6">
      {fixedMarket && (
        <p className="flex items-center gap-2 text-[16px] font-bold">
          <Flag code={fixedMarket} size={20} />
          {marketName(fixedMarket)}
          <span className="pf-small pf-muted font-normal">· the market requested</span>
        </p>
      )}
      {!wave && !fixedMarket && (
        <fieldset>
          <legend className="field-label">Markets</legend>
          <p className="field-hint mb-3">The same wave is created in each market you tick.</p>
          <div className="pf-markets">
            {MARKETS.map((market) => (
              <label key={market.code} className="pf-market">
                <input
                  type="checkbox"
                  checked={form.markets.includes(market.code)}
                  onChange={(event) =>
                    set(
                      "markets",
                      event.target.checked
                        ? [...form.markets, market.code]
                        : form.markets.filter((code) => code !== market.code),
                    )
                  }
                />
                <Flag code={market.code} size={18} />
                {market.name}
              </label>
            ))}
          </div>
          {fields.markets && <p className="field-error mt-2">Tick at least one market.</p>}
        </fieldset>
      )}

      <div className="pf-form-grid" data-cols="2">
        <SelectField
          id={`${id}-type`}
          label="Wave type"
          value={form.type}
          onChange={(event) => {
            const type = event.target.value as WaveType;
            setForm((current) => ({ ...current, type, ...termsFor(type, defaults) }));
          }}
        >
          <option value="standard">Standard</option>
          <option value="free">Free</option>
        </SelectField>
        {/* a wave answering a request is published: the client books it */}
        {!request && (
          <SelectField
            id={`${id}-status`}
            label="Status"
            value={form.status}
            onChange={(event) => set("status", event.target.value as WaveStatus)}
            hint={
              wave
                ? "Only published waves are shown to clients and can be booked. If this wave is booked, the clients who booked it are emailed when you cancel it or change its dates."
                : "Only published waves are shown to clients and can be booked."
            }
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="cancelled">Cancelled</option>
          </SelectField>
        )}
      </div>

      <fieldset>
        <legend className="field-label mb-3">The four dates</legend>
        <div className="pf-form-grid" data-cols="2">
          {dateField("questionsDue", "Questions to be received by")}
          {dateField("fieldworkStart", "Start of fieldwork")}
          {dateField("fieldworkEnd", "End of fieldwork")}
          {dateField("deliveryDate", "Data and tabulations delivered")}
        </div>
      </fieldset>

      <fieldset>
        <legend className="field-label mb-3">Price, per client group</legend>
        <div className="pf-form-grid" data-cols="2">
          <Field
            id={`${id}-base`}
            name="base"
            label="Base price (€, excl. VAT)"
            inputMode="decimal"
            placeholder={!wave && form.type === "standard" ? "Each market’s price" : undefined}
            value={form.base}
            onChange={(event) => set("base", event.target.value)}
            error={fieldMessage(fields.basePriceCents)}
            hint={
              !wave && form.type === "standard" && form.base.trim() === ""
                ? form.markets.length
                  ? form.markets
                      .map((code) => `${marketName(code)} ${euros(defaults.marketPrices[code] ?? defaults.basePriceCents)}`)
                      .join(" · ")
                  : "Left empty, each market gets its own price from Settings."
                : undefined
            }
          />
          <Field
            id={`${id}-included`}
            name="included"
            label="Questions included in the base price"
            inputMode="numeric"
            value={form.included}
            onChange={(event) => set("included", event.target.value)}
            error={fieldMessage(fields.includedQuestions)}
          />
          <Field
            id={`${id}-extra`}
            name="extra"
            label="Each additional question (€)"
            inputMode="decimal"
            value={form.extra}
            onChange={(event) => set("extra", event.target.value)}
            error={fieldMessage(fields.extraPriceCents)}
          />
          <Field
            id={`${id}-max`}
            name="max"
            label="Most questions per group"
            inputMode="numeric"
            placeholder="No limit"
            value={form.max}
            onChange={(event) => set("max", event.target.value)}
            error={fieldMessage(fields.maxQuestions)}
          />
          <Field
            id={`${id}-sample`}
            name="sampleSize"
            label="Interviews (completes)"
            inputMode="numeric"
            value={form.sampleSize}
            onChange={(event) => set("sampleSize", event.target.value)}
            error={fieldMessage(fields.sampleSize)}
          />
          {wave && (
            <Field
              id={`${id}-languages`}
              name="languages"
              label="Fieldwork languages"
              value={form.languages}
              onChange={(event) => set("languages", event.target.value)}
              error={fieldMessage(fields.languages)}
              hint="Language codes, e.g. de, fr. Clients must send questions in these."
            />
          )}
        </div>
        {wave && (
          <p className="field-hint mt-3">
            Bookings already made keep the price they were made at; new prices apply to new bookings.
          </p>
        )}
      </fieldset>

      <TextArea
        id={`${id}-notes`}
        label="Notes for clients"
        optional="optional"
        hint="Shown on the wave's page in the portal, e.g. a target group or a topic."
        rows={3}
        maxLength={2000}
        value={form.notes}
        onChange={(event) => set("notes", event.target.value)}
      />

      {request && (
        <div className="grid gap-4 rounded-[16px] bg-cream p-4">
          <label className="pf-check">
            <input type="checkbox" checked={email} onChange={(event) => setEmail(event.target.checked)} />
            Email {request.by.name} that the request is approved, with a link to book the wave
          </label>
          {email && (
            <TextArea
              id={`${id}-message`}
              label="Message"
              optional="optional"
              hint="Added to the email as you write it, and shown with the request on the client's dashboard. The rest of the email is in the client's language."
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              error={fieldMessage(fields.note)}
            />
          )}
        </div>
      )}

      <div>
        <Failure message={failure} />
        <div className="pf-dialog-actions mt-0">
          <Submit busy={busy} className="btn btn-sun pf-btn">
            {request
              ? "Create the wave and approve"
              : wave
                ? "Save wave"
                : form.markets.length > 1
                  ? `Create waves: ${form.markets.length}`
                  : "Create wave"}
          </Submit>
          <button type="button" className="btn pf-btn-plain pf-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}
