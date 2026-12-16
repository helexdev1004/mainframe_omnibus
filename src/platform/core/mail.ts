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
  email: { to: string; subject: string; body: string; kind: string; html?: string },
) {
  const id = newId();
  await sql.run(
    `insert into emails (id, at, to_addr, subject, body, kind, status, html)
     values (?, ?, ?, ?, ?, ?, 'logged', ?)`,
    [id, ctx.now.toISOString(), email.to, email.subject, email.body, email.kind, email.html ?? ""],
  );
  ctx.outbox.push({ id, to: email.to, subject: email.subject, text: email.body, html: email.html });
}

/**
 * Sends what a request recorded. Called once the request's work is saved:
 * never inside a transaction (sending is slow), and a failure to send does
 * not undo the work – it shows as "failed" on the admin's Emails page.
 */
export async function flushMail(ctx: Ctx) {
  const pending = ctx.outbox.splice(0);
  if (!ctx.deliver) return;
  for (const email of pending) {
    // the sample data's people are invented: their emails are only recorded
    if (isSampleAddress(email.to)) continue;
    let status: "sent" | "failed" = "failed";
    let error = "";
    try {
      const result = await ctx.deliver(email);
      status = result.status;
      error = result.error ?? "";
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
    }
    await ctx.sql.run(`update emails set status = ?, error = ? where id = ?`, [
      status,
      error.slice(0, 500),
      email.id,
    ]);
  }
}

/** An email to a client, in their language, from the dictionaries' templates. */
export async function mailClient(
  sql: Sql,
  ctx: Ctx,
  to: { email: string; first_name: string; locale: string },
  template: ClientTemplate,
  values: Record<string, string> = {},
  /** paragraphs added after the template's own, e.g. a personal note */
  extra: string[] = [],
) {
  const lang = isLocale(to.locale) ? to.locale : "en";
  const dictionary = getDictionary(lang);
  const copy = dictionary.emails;
  const greeting = fill(copy.greeting, { name: to.first_name });
  // a paragraph that is only an empty value (an optional note left out) goes
  const paragraphs = [
    ...copy[template].body.map((paragraph) => fill(paragraph, values)).filter((text) => text.trim()),
    ...extra,
  ];
  const subject = fill(copy[template].subject, values);
  await record(sql, ctx, {
    to: to.email,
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
};

/** An email to the mainframe team (English), about something that needs them. */
export async function mailTeam(
  sql: Sql,
  ctx: Ctx,
  kind: string,
  subject: string,
  paragraphs: string[],
) {
  const { notifyEmails } = await getSettings(sql);
  let recipients = notifyEmails
    .split(/[,;\s]+/)
    .map((address) => address.trim())
    .filter(Boolean);
  if (!recipients.length) {
    const admins = await sql.all<{ email: string }>(
      `select email from users where role = 'admin' and status = 'active'`,
    );
    recipients = admins.map((admin) => admin.email);
  }
  const signature = "mainframe omnibus platform";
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
