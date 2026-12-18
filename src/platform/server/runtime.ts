import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Ctx, Deliver, DeliverBatch } from "../core/context";
import { migrate } from "../core/schema";
import { DEMO_PASSWORD, ensureAdmin, ensureSettings, seedDemo } from "../core/seed";
import { one, type Sql } from "../core/sql";
import { openLibsql } from "./libsql";

/* ------------------------------------------------------------------ */
/* The platform on a server. Configuration (see .env.example):         */
/*                                                                     */
/*   DATABASE_URL         file:/path/to/omnibus.db, or libsql://… (Turso)
/*   DATABASE_AUTH_TOKEN  for a hosted database                        */
/*   (or TURSO_DATABASE_URL / TURSO_AUTH_TOKEN, as Vercel's Turso       */
/*   integration names them)                                           */
/*   APP_URL              the site's public address, for links in emails
/*   ADMIN_EMAIL / ADMIN_PASSWORD   the first admin account            */
/*   RESEND_API_KEY / EMAIL_FROM    to really send emails (resend.com) */
/*   EMAIL_REPLY_TO       where answers to those emails go (optional)  */
/*   CRON_SECRET          optional: what Vercel Cron sends with its    */
/*                        calls (the weekly email: core/weekly.ts)     */
/*   SEED_DEMO_DATA       "true" fills an empty database with samples  */
/* ------------------------------------------------------------------ */

const production = process.env.NODE_ENV === "production";

// OWASP's recommendation for PBKDF2-HMAC-SHA256
const PASSWORD_ITERATIONS = 600_000;

export const SESSION_COOKIE = "mainframe_session";

function databaseUrl() {
  // TURSO_*: the names Vercel's Turso integration sets
  const url = process.env.DATABASE_URL ?? process.env.TURSO_DATABASE_URL;
  if (url) return url;
  if (production) throw new Error("DATABASE_URL is not set: the platform has no database to use.");
  // development: a file in the home folder (outside the project, which may be
  // in a synced folder that does not get along with database files)
  const folder = join(homedir(), ".mainframe-omnibus");
  mkdirSync(folder, { recursive: true });
  return `file:${join(folder, "dev.db").replace(/\\/g, "/")}`;
}

// RESEND_API_URL is only for tests: it points the server at a stand-in for
// Resend, so a test can see exactly what would be sent.
const RESEND_URL = (process.env.RESEND_API_URL ?? "https://api.resend.com").replace(/\/+$/, "");

/** An email as Resend takes it. */
const resendEmail = (email: Parameters<Deliver>[0]) => ({
  // e.g. "Main Frame Omnibus <omnibus@mainframemr.com>": the address's domain
  // must be verified in Resend
  from: process.env.EMAIL_FROM ?? "Main Frame Omnibus <onboarding@resend.dev>",
  to: [email.to],
  ...(email.bcc && { bcc: [email.bcc] }),
  // where answers go: the sending domain may have no mailbox of its own
  ...(process.env.EMAIL_REPLY_TO && { reply_to: process.env.EMAIL_REPLY_TO }),
  subject: email.subject,
  text: email.text,
  ...(email.html && { html: email.html }),
});

const toResend = (path: string, body: unknown) =>
  fetch(`${RESEND_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

const deliver: Deliver | null = process.env.RESEND_API_KEY
  ? async (email) => {
      const response = await toResend("/emails", resendEmail(email));
      if (response.ok) return { status: "sent" };
      return { status: "failed", error: `${response.status} ${await response.text()}` };
    }
  : null;

// up to 100 emails in one call (Resend's batch endpoint): all go, or none
const deliverBatch: DeliverBatch | null = process.env.RESEND_API_KEY
  ? async (emails) => {
      const response = await toResend("/emails/batch", emails.map(resendEmail));
      if (response.ok) return emails.map(() => ({ status: "sent" as const }));
      const error = `${response.status} ${await response.text()}`;
      return emails.map(() => ({ status: "failed" as const, error }));
    }
  : null;

const contextFor = (sql: Sql, siteUrl: string, session: string | null, ip: string): Ctx => ({
  sql,
  now: new Date(),
  session,
  ip,
  siteUrl,
  demo: false,
  passwordIterations: PASSWORD_ITERATIONS,
  deliver,
  deliverBatch,
  outbox: [],
  out: {},
});

async function start(): Promise<Sql> {
  const { sql } = openLibsql(databaseUrl(), process.env.DATABASE_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN);
  await migrate(sql);
  await ensureSettings(sql);

  const ctx = contextFor(sql, process.env.APP_URL ?? "http://localhost:3000", null, "startup");
  const empty = !(await one(sql, `select id from users limit 1`));
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  // Sample data: on request, and by default on a developer's empty database.
  const seed = process.env.SEED_DEMO_DATA ?? (production ? "false" : "true");
  if (empty && seed === "true") {
    await seedDemo(ctx);
    ctx.outbox.length = 0; // the sample emails are records only: nothing is sent
    console.log(`[omnibus] sample data created; every sample account has the password "${DEMO_PASSWORD}"`);
  }
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const created = await ensureAdmin(ctx, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      firstName: "Main Frame",
      lastName: "Admin",
    });
    if (created) console.log(`[omnibus] admin account created for ${ADMIN_EMAIL}`);
  } else if (!(await one(sql, `select id from users where role = 'admin' limit 1`))) {
    console.warn("[omnibus] there is no admin account: set ADMIN_EMAIL and ADMIN_PASSWORD and restart.");
  }
  return sql;
}

// one database per server process, also across the dev server's reloads
const shared = globalThis as { __omnibusDatabase?: Promise<Sql> };

const database = () =>
  (shared.__omnibusDatabase ??= start().catch((error) => {
    shared.__omnibusDatabase = undefined;
    throw error;
  }));

function cookieValue(header: string | null, name: string) {
  for (const part of (header ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return null;
}

/** The address the visitor used, for links in emails when APP_URL is not set. */
function originOf(request: Request) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const protocol = request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
  return host ? `${protocol}://${host}` : new URL(request.url).origin;
}

/**
 * Whether a request may start the scheduled work (the weekly email). With a
 * CRON_SECRET only Vercel Cron may: it sends "Authorization: Bearer
 * <CRON_SECRET>". Without one, anyone may call it, which is harmless: the
 * weekly email goes only on Mondays between 10:00 and 12:00 in Brussels, and
 * only once (see core/weekly.ts).
 */
function fromScheduler(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  // compared in full, whatever the first difference, so timing tells nothing
  let difference = given.length ^ expected.length;
  for (let index = 0; index < expected.length; index++) {
    difference |= (given.charCodeAt(index) || 0) ^ expected.charCodeAt(index);
  }
  return difference === 0;
}

export async function serverContext(request: Request): Promise<Ctx> {
  const siteUrl = (process.env.APP_URL ?? originOf(request)).replace(/\/+$/, "");
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  return {
    ...contextFor(await database(), siteUrl, cookieValue(request.headers.get("cookie"), SESSION_COOKIE), ip),
    cron: fromScheduler(request),
  };
}

/** The Set-Cookie header that starts (or, with null, ends) a session. */
export function sessionCookie(session: { secret: string; persistent: boolean } | null) {
  const flags = `Path=/; HttpOnly; SameSite=Lax${production ? "; Secure" : ""}`;
  if (!session) return `${SESSION_COOKIE}=; ${flags}; Max-Age=0`;
  // without Max-Age the cookie goes when the browser is closed
  const age = session.persistent ? `; Max-Age=${60 * 60 * 24 * 30}` : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(session.secret)}; ${flags}${age}`;
}
