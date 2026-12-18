import { isEmail } from "@/lib/validation";
import { sha256 } from "./crypto";
import { isDay } from "./dates";
import { one, type Sql } from "./sql";
import type { GroupRef, Role, SessionUser, UserStatus } from "./types";

/* ------------------------------------------------------------------ */
/* What a request handler is given                                     */
/* ------------------------------------------------------------------ */
export type Deliver = (email: {
  to: string;
  subject: string;
  text: string;
  /** the designed version (emailHtml.ts); the text is its plain fallback */
  html?: string;
  /** a blind copy for the team's own inbox */
  bcc?: string;
}) => Promise<{ status: "sent" | "failed"; error?: string }>;

/** Sends up to 100 emails in one call (the weekly email); a result per email, in order. */
export type DeliverBatch = (
  emails: Parameters<Deliver>[0][],
) => Promise<{ status: "sent" | "failed"; error?: string }[]>;

export type Ctx = {
  sql: Sql;
  now: Date;
  /** the session secret the visitor sent, if any */
  session: string | null;
  /** who is asking, for rate limits */
  ip: string;
  /** the site's address without a trailing slash; links in emails start with it */
  siteUrl: string;
  /** the in-browser demo: nothing leaves the browser */
  demo: boolean;
  /** PBKDF2 rounds for new passwords */
  passwordIterations: number;
  /** sends an email for real; null when emails are only recorded */
  deliver: Deliver | null;
  /** sends many at once, where the email service can; used for 3 or more */
  deliverBatch?: DeliverBatch | null;
  /** emails recorded by this request, sent once its work is saved (see mail.ts) */
  outbox: { id: string; to: string; subject: string; text: string; html?: string; bcc?: string }[];
  /**
   * the request is the scheduler's (Vercel Cron, with the CRON_SECRET), for
   * the weekly email; false for every visitor
   */
  cron?: boolean;
  /** a handler sets this to start (secret) or end (null) the visitor's session */
  out: { session?: { secret: string; persistent: boolean } | null };
};

/* ------------------------------------------------------------------ */
/* Failing                                                             */
/* ------------------------------------------------------------------ */
/**
 * A failure the visitor is told about. `code` is looked up in the pages'
 * dictionaries; `fields` says which inputs were wrong, and how.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public fields?: Record<string, string>,
  ) {
    super(code);
  }
}

export const notFound = () => new ApiError(404, "notFound");

/* ------------------------------------------------------------------ */
/* Reading input                                                       */
/* ------------------------------------------------------------------ */
export type Input = Record<string, unknown>;

export const isObject = (value: unknown): value is Input =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Reads and checks the fields of a request. Problems are collected, so the
 * form can mark every wrong field at once: call done() when finished.
 */
export class Check {
  errors: Record<string, string> = {};

  constructor(
    private input: Input,
    /** prefixed to field names in errors, e.g. "questions.0." */
    private prefix = "",
  ) {}

  fail(key: string, code: string) {
    this.errors[this.prefix + key] ??= code;
  }

  /** the value as it was sent, unchecked */
  raw(key: string) {
    return this.input[key];
  }

  text(key: string, { min = 1, max = 200 } = {}) {
    const raw = this.input[key];
    const value = typeof raw === "string" ? raw.trim() : "";
    if (value.length < min) this.fail(key, value ? "tooShort" : "required");
    else if (value.length > max) this.fail(key, "tooLong");
    return value;
  }

  /** multi-line text: keeps its line breaks */
  lines(key: string, { min = 0, max = 2000 } = {}) {
    const value = this.text(key, { min, max });
    return value.replace(/\r\n?/g, "\n");
  }

  email(key: string) {
    const value = this.text(key, { max: 254 }).toLowerCase();
    if (value && !isEmail(value)) this.fail(key, "email");
    return value;
  }

  day(key: string) {
    const value = this.input[key];
    if (!isDay(value)) {
      this.fail(key, value ? "date" : "required");
      return "";
    }
    return value;
  }

  int(key: string, { min = 0, max = 1_000_000_00 } = {}) {
    const raw = this.input[key];
    const value = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() ? Number(raw) : NaN;
    if (!Number.isInteger(value)) {
      this.fail(key, raw === undefined || raw === "" || raw === null ? "required" : "number");
      return 0;
    }
    if (value < min || value > max) this.fail(key, "range");
    return value;
  }

  oneOf<T extends string>(key: string, options: readonly T[]): T {
    const value = this.input[key];
    if (typeof value === "string" && (options as readonly string[]).includes(value)) return value as T;
    this.fail(key, value ? "option" : "required");
    return options[0];
  }

  bool(key: string) {
    return this.input[key] === true;
  }

  merge(other: Check) {
    Object.assign(this.errors, { ...other.errors, ...this.errors });
  }

  done() {
    if (Object.keys(this.errors).length) throw new ApiError(422, "invalid", this.errors);
  }
}

/* ------------------------------------------------------------------ */
/* Who is asking                                                       */
/* ------------------------------------------------------------------ */
export type UserRow = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  status: UserStatus;
  group_id: string | null;
  password_hash: string | null;
  locale: string;
  created_at: string;
  last_login_at: string | null;
  weekly_email: number;
};

export const fullName = (row: { first_name: string; last_name: string }) =>
  `${row.first_name} ${row.last_name}`.trim();

export async function currentUser(ctx: Ctx): Promise<UserRow | null> {
  if (!ctx.session) return null;
  const row = await one<UserRow & { expires_at: string }>(
    ctx.sql,
    `select u.*, s.expires_at from sessions s join users u on u.id = s.user_id where s.hash = ?`,
    [await sha256(ctx.session)],
  );
  if (!row || row.expires_at <= ctx.now.toISOString() || row.status !== "active") return null;
  return row;
}

export async function requireUser(ctx: Ctx) {
  const user = await currentUser(ctx);
  if (!user) throw new ApiError(401, "session");
  return user;
}

/** A client who belongs to a group: the only people who can book. */
export async function requireClient(ctx: Ctx) {
  const user = await requireUser(ctx);
  if (user.role !== "client" || !user.group_id) throw new ApiError(403, "forbidden");
  return user as UserRow & { group_id: string };
}

export async function requireAdmin(ctx: Ctx) {
  const user = await requireUser(ctx);
  if (user.role !== "admin") throw new ApiError(403, "forbidden");
  return user;
}

export async function groupRef(sql: Sql, id: string | null): Promise<GroupRef | null> {
  if (!id) return null;
  return one<GroupRef>(sql, `select id, name from client_groups where id = ?`, [id]);
}

export async function toSessionUser(sql: Sql, row: UserRow): Promise<SessionUser> {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    role: row.role,
    locale: row.locale,
    group: await groupRef(sql, row.group_id),
    weeklyEmail: row.weekly_email !== 0,
  };
}

/* ------------------------------------------------------------------ */
/* Rate limits                                                         */
/* ------------------------------------------------------------------ */
/** Allows `max` uses of `key` per window; beyond that, fails with "rateLimited". */
export async function limit(ctx: Ctx, key: string, max: number, minutes: number) {
  const now = ctx.now.toISOString();
  const row = await one<{ count: number; reset_at: string }>(
    ctx.sql,
    `select count, reset_at from rate_limits where key = ?`,
    [key],
  );
  if (!row || row.reset_at <= now) {
    const resetAt = new Date(ctx.now.getTime() + minutes * 60_000).toISOString();
    await ctx.sql.run(
      `insert into rate_limits (key, count, reset_at) values (?, 1, ?)
       on conflict (key) do update set count = 1, reset_at = excluded.reset_at`,
      [key, resetAt],
    );
    return;
  }
  if (row.count >= max) throw new ApiError(429, "rateLimited");
  await ctx.sql.run(`update rate_limits set count = count + 1 where key = ?`, [key]);
}

export const clearLimit = (ctx: Ctx, key: string) =>
  ctx.sql.run(`delete from rate_limits where key = ?`, [key]);

/* ------------------------------------------------------------------ */
/* Links                                                               */
/* ------------------------------------------------------------------ */
const localePath = (locale: string) => (locale === "en" ? "/" : `/${locale}/`);

/** The address of a page of the site, in a language, for an email. */
export const siteLink = (ctx: Ctx, locale: string, page: string) =>
  `${ctx.siteUrl}${localePath(locale)}${page}`;
