import { fill, getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import type { PlatformDictionary } from "@/i18n/dictionaries/en.platform";
import { isSampleAddress } from "../demo/accounts";
import type { Ctx } from "./context";
import { newId } from "./crypto";
import { emailHtml } from "./emailHtml";
import { getSettings } from "./settings";
import type { Sql } from "./sql";

// Every email goes through here and is recorded in the `emails` table, sent
// or not: that table is the admin's "Emails" page.

type Templates = PlatformDictionary["emails"];
export type ClientTemplate = {
  [K in keyof Templates]: Templates[K] extends { subject: string } ? K : never;
}[keyof Templates];

/**
 * Records an email; the plain text is what the admin's Emails page shows,
 * and the designed HTML version (emailHtml.ts) goes out beside it.
 */
async function record(
  sql: Sql,
  ctx: Ctx,
  email: { to: string; subject: string; body: string; kind: string; html?: string; bcc?: string },
) {
  const id = newId();
  const bcc = email.bcc ?? "";
  await sql.run(
    `insert into emails (id, at, to_addr, subject, body, kind, status, html, bcc)
     values (?, ?, ?, ?, ?, ?, 'logged', ?, ?)`,
    [id, ctx.now.toISOString(), email.to, email.subject, email.body, email.kind, email.html ?? "", bcc],
  );
  ctx.outbox.push({
    id,
    to: email.to,
    subject: email.subject,
    text: email.body,
    html: email.html,
    ...(bcc && { bcc }),
  });
}

// Resend takes at most 2 requests a second: sends are spaced out, and one
// that is turned away for going too fast (429) is tried once more.
const SEND_GAP_MS = 550;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends what a request recorded. Called once the request's work is saved:
 * never inside a transaction (sending is slow), and a failure to send does
 * not undo the work – it shows as "failed" on the admin's Emails page.
 */
export async function flushMail(ctx: Ctx) {
  // the sample data's people are invented: their emails are only recorded
  const pending = ctx.outbox.splice(0).filter((email) => !isSampleAddress(email.to));
  if (!ctx.deliver) return;
  const save = (id: string, result: { status: "sent" | "failed"; error?: string }) =>
    ctx.sql.run(`update emails set status = ?, error = ? where id = ?`, [
      result.status,
      (result.error ?? "").slice(0, 500),
      id,
    ]);

  // many at once (the weekly email): in batches of 100, one call each
  if (ctx.deliverBatch && pending.length >= 3) {
    for (let start = 0; start < pending.length; start += 100) {
      const batch = pending.slice(start, start + 100);
      let results: { status: "sent" | "failed"; error?: string }[] = [];
      for (let attempt = 0; attempt < 2; attempt++) {
        if (start || attempt) await wait(attempt ? 1200 : SEND_GAP_MS);
        try {
          results = await ctx.deliverBatch(batch);
        } catch (cause) {
          const error = cause instanceof Error ? cause.message : String(cause);
          results = batch.map(() => ({ status: "failed" as const, error }));
        }
        if (!results.some((result) => result.error?.startsWith("429"))) break;
      }
      for (const [index, email] of batch.entries()) {
        await save(email.id, results[index] ?? { status: "failed", error: "no result" });
      }
    }
    return;
  }

  let last = 0;
  for (const email of pending) {
    let status: "sent" | "failed" = "failed";
    let error = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      const since = Date.now() - last;
      if (since < SEND_GAP_MS) await wait(SEND_GAP_MS - since);
      last = Date.now();
      try {
        const result = await ctx.deliver(email);
        status = result.status;
        error = result.error ?? "";
      } catch (cause) {
        status = "failed";
        error = cause instanceof Error ? cause.message : String(cause);
      }
      if (status === "sent" || !error.startsWith("429")) break;
      await wait(1200);
    }
    await save(email.id, { status, error });
  }
}

// Emails holding a link that signs the client in are never copied to the
// team's inbox: whoever reads that inbox could otherwise use the link.
const NOT_COPIED = new Set<ClientTemplate>(["invite", "reset"]);

/**
 * An email to a client, in their language, from the dictionaries' templates.
 * A value given as a list replaces a paragraph that is only its placeholder
 * ("{waves}") with paragraphs of its own. The team's inbox (settings.bccEmail)
 * gets a blind copy, unless `copy` is false.
 */
export async function mailClient(
  sql: Sql,
  ctx: Ctx,
  to: { email: string; first_name: string; locale: string },
  template: ClientTemplate,
  values: Record<string, string | string[]> = {},
  /** paragraphs added after the template's own, e.g. a personal note */
  extra: string[] = [],
  { copy: copied = true } = {},
) {
  const lang = isLocale(to.locale) ? to.locale : "en";
  const dictionary = getDictionary(lang);
  const copy = dictionary.emails;
  const greeting = fill(copy.greeting, { name: to.first_name });
  const texts = Object.fromEntries(
    Object.entries(values).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  const paragraphs = [
    ...copy[template].body.flatMap((paragraph) => {
      const block = /^\{(\w+)\}$/.exec(paragraph.trim());
      const list = block ? values[block[1]] : undefined;
      return Array.isArray(list) ? list : [fill(paragraph, texts)];
    }),
    ...extra,
    // a paragraph that is only an empty value (an optional note left out) goes
  ].filter((text) => text.trim());
  const subject = fill(copy[template].subject, texts);
  const { bccEmail } = await getSettings(sql);
  const bcc =
    copied && bccEmail && !NOT_COPIED.has(template) && bccEmail.toLowerCase() !== to.email.toLowerCase()
      ? bccEmail
      : "";
  await record(sql, ctx, {
    to: to.email,
    bcc,
    subject,
    body: [greeting, ...paragraphs, copy.signature].join("\n\n"),
    kind: template,
    html: emailHtml({
      lang,
      subject,
      greeting,
      paragraphs,
      signature: copy.signature,
      button: (copy.buttons as Partial<Record<ClientTemplate, string>>)[template],
      copyLink: copy.copyLink,
      tagline: dictionary.footer.tagline,
      siteUrl: ctx.siteUrl,
    }),
  });
}

// The labels of the buttons in the team's emails (English), by kind; an
// email not listed here takes its label from the line before its link.
const TEAM_BUTTONS: Record<string, string> = {
  "team.request": "Review the request",
  "team.waveRequest": "Review the request",
  "team.digest": "Open the dashboard",
};

/** Who gets the team's emails: Settings → Emails, or else every active admin. */
export async function teamRecipients(sql: Sql) {
  const { notifyEmails } = await getSettings(sql);
  const listed = notifyEmails
    .split(/[,;\s]+/)
    .map((address) => address.trim())
    .filter(Boolean);
  if (listed.length) return listed;
  const admins = await sql.all<{ email: string }>(`select email from users where role = 'admin' and status = 'active'`);
  return admins.map((admin) => admin.email);
}

/**
 * An email to the Main Frame team (English), about something that needs
 * them, sent straight away. Only when the team has chosen that (Settings →
 * Emails): by default it is told once an hour instead (teamDigest.ts).
 */
export async function mailTeam(
  sql: Sql,
  ctx: Ctx,
  kind: string,
  subject: string,
  paragraphs: string[],
) {
  if ((await getSettings(sql)).teamEmails !== "instant") return;
  await mailTeamNow(sql, ctx, kind, subject, paragraphs, await teamRecipients(sql));
}

/** An email to the team (or to `recipients`), whatever the settings say. */
export async function mailTeamNow(
  sql: Sql,
  ctx: Ctx,
  kind: string,
  subject: string,
  paragraphs: string[],
  recipients: string[],
) {
  const signature = "Main Frame omnibus platform";
  const body = [...paragraphs, signature].join("\n\n");
  const html = emailHtml({
    lang: "en",
    subject,
    paragraphs,
    signature,
    button: TEAM_BUTTONS[kind],
    copyLink: "If the button does not work, copy this link into your browser:",
    tagline: "Hello! Omnibus – the team's notifications",
    siteUrl: ctx.siteUrl,
  });
  for (const to of recipients) await record(sql, ctx, { to, subject, body, kind, html });
}
