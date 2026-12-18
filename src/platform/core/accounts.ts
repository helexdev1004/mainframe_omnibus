import { isLocale } from "@/i18n/config";
import { isName, isVat, normaliseVat } from "@/lib/validation";
import {
  ApiError,
  Check,
  clearLimit,
  currentUser,
  fullName,
  limit,
  requireUser,
  siteLink,
  toSessionUser,
  type Ctx,
  type Input,
  type UserRow,
} from "./context";
import { hashPassword, newId, newSecret, sha256, verifyPassword } from "./crypto";
import { mailClient, mailTeam } from "./mail";
import { one, type Sql } from "./sql";
import type { Me } from "./types";
import { notify } from "./waves";

// Getting in: asking for access, logging in and out, and the single-use
// links that activate an account or reset its password.

export const MIN_PASSWORD = 10;
export const INVITE_DAYS = 7;
const RESET_HOURS = 2;

const hours = (ctx: Ctx, count: number) =>
  new Date(ctx.now.getTime() + count * 3_600_000).toISOString();

/* ------------------------------------------------------------------ */
/* Asking for access (the registration form)                           */
/* ------------------------------------------------------------------ */
export async function requestAccess(ctx: Ctx, input: Input) {
  await limit(ctx, `request:${ctx.ip}`, ctx.demo ? 500 : 10, 60);

  const check = new Check(input);
  const firstName = check.text("firstName", { max: 60 });
  const lastName = check.text("lastName", { max: 60 });
  if (firstName && !isName(firstName)) check.fail("firstName", "name");
  if (lastName && !isName(lastName)) check.fail("lastName", "name");
  const company = check.text("company", { min: 2, max: 120 });
  const email = check.email("email");
  const vat = normaliseVat(check.text("vat", { max: 40 }));
  if (vat && !isVat(vat)) check.fail("vat", "vat");
  const locale = isLocale(String(input.locale)) ? String(input.locale) : "en";
  check.done();

  await ctx.sql.tx(async (sql) => {
    // The answer is the same whether or not the address is known, so the form
    // cannot be used to find out who has an account: the email tells them.
    const user = await one<UserRow>(sql, `select * from users where email = ?`, [email]);
    if (user) {
      // someone approved but not yet activated has no password to log in
      // with: they get a fresh activation link instead
      if (user.status === "invited") await sendInvite(sql, ctx, user);
      else if (user.status !== "disabled") {
        await mailClient(sql, ctx, user, "existingAccount", {
          link: siteLink(ctx, user.locale, "login/"),
        });
      }
      return;
    }

    // sending the form again updates the request that is still waiting
    const waiting = await one<{ id: string }>(
      sql,
      `select id from access_requests where email = ? and status = 'pending'`,
      [email],
    );
    if (waiting) {
      await sql.run(
        `update access_requests set first_name = ?, last_name = ?, company = ?, vat = ?, locale = ?
          where id = ?`,
        [firstName, lastName, company, vat, locale, waiting.id],
      );
      return;
    }

    const id = newId();
    await sql.run(
      `insert into access_requests
         (id, first_name, last_name, company, email, vat, locale, status, created_at)
       values (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [id, firstName, lastName, company, email, vat, locale, ctx.now.toISOString()],
    );
    const name = `${firstName} ${lastName}`;
    await notify(sql, ctx, "request.new", { requestId: id, name, company });
    await mailTeam(sql, ctx, "team.request", `New access request: ${name}, ${company}`, [
      `${name} has requested access to the omnibus platform.`,
      `Company: ${company}\nEmail: ${email}\nVAT / Tax ID: ${vat}`,
      `Review the request and assign a client group: ${ctx.siteUrl}/admin/?tab=requests`,
    ]);
    await mailClient(
      sql,
      ctx,
      { email, first_name: firstName, locale },
      "requestReceived",
      { company },
    );
  });

  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Sessions                                                            */
/* ------------------------------------------------------------------ */
async function startSession(sql: Sql, ctx: Ctx, user: UserRow, persistent: boolean) {
  const secret = newSecret();
  const now = ctx.now.toISOString();
  await sql.run(`insert into sessions (hash, user_id, created_at, expires_at) values (?, ?, ?, ?)`, [
    await sha256(secret),
    user.id,
    now,
    // "keep me logged in": 30 days; otherwise half a day
    hours(ctx, persistent ? 24 * 30 : 12),
  ]);
  await sql.run(`update users set last_login_at = ? where id = ?`, [now, user.id]);
  // tidy up while we are here
  await sql.run(`delete from sessions where expires_at <= ?`, [now]);
  ctx.out.session = { secret, persistent };
}

export async function login(ctx: Ctx, input: Input): Promise<Me> {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (!email || !password) throw new ApiError(422, "invalid");

  await limit(ctx, `login:${email}`, 8, 15);
  await limit(ctx, `login-ip:${ctx.ip}`, ctx.demo ? 5000 : 40, 15);

  const user = await one<UserRow>(ctx.sql, `select * from users where email = ?`, [email]);
  // an unknown address still costs a password check, so timing tells nothing
  const stored =
    user?.password_hash ??
    `pbkdf2$${ctx.passwordIterations}$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=`;
  const matches = await verifyPassword(password, stored);
  if (!user || !user.password_hash || !matches || user.status !== "active") {
    throw new ApiError(401, "credentials");
  }

  await clearLimit(ctx, `login:${email}`);
  await startSession(ctx.sql, ctx, user, input.remember === true);
  return { user: await toSessionUser(ctx.sql, user), demo: ctx.demo };
}

export async function logout(ctx: Ctx) {
  if (ctx.session) {
    await ctx.sql.run(`delete from sessions where hash = ?`, [await sha256(ctx.session)]);
  }
  ctx.out.session = null;
  return { ok: true };
}

export async function me(ctx: Ctx): Promise<Me> {
  const user = await currentUser(ctx);
  return { user: user ? await toSessionUser(ctx.sql, user) : null, demo: ctx.demo };
}

/* ------------------------------------------------------------------ */
/* Links by email: activating an account, resetting a password         */
/* ------------------------------------------------------------------ */
async function issueToken(sql: Sql, ctx: Ctx, userId: string, kind: "invite" | "reset") {
  const secret = newSecret();
  // a new link replaces the ones sent before
  await sql.run(`delete from tokens where user_id = ? and used_at is null`, [userId]);
  await sql.run(`insert into tokens (hash, user_id, kind, expires_at) values (?, ?, ?, ?)`, [
    await sha256(secret),
    userId,
    kind,
    hours(ctx, kind === "invite" ? 24 * INVITE_DAYS : RESET_HOURS),
  ]);
  return secret;
}

const passwordLink = (ctx: Ctx, locale: string, secret: string) =>
  `${siteLink(ctx, locale, "password/")}?token=${secret}`;

/** Emails someone the link that lets them choose their first password. */
export async function sendInvite(sql: Sql, ctx: Ctx, user: UserRow) {
  const secret = await issueToken(sql, ctx, user.id, "invite");
  await mailClient(sql, ctx, user, "invite", {
    link: passwordLink(ctx, user.locale, secret),
    days: String(INVITE_DAYS),
  });
}

export async function sendReset(sql: Sql, ctx: Ctx, user: UserRow) {
  const secret = await issueToken(sql, ctx, user.id, "reset");
  await mailClient(sql, ctx, user, "reset", { link: passwordLink(ctx, user.locale, secret) });
}

export async function forgotPassword(ctx: Ctx, input: Input) {
  const check = new Check(input);
  const email = check.email("email");
  check.done();
  await limit(ctx, `forgot:${ctx.ip}`, ctx.demo ? 500 : 10, 60);
  await limit(ctx, `forgot:${email}`, 5, 60);

  // the same answer either way: only the email says whether there is an account
  const user = await one<UserRow>(ctx.sql, `select * from users where email = ?`, [email]);
  if (user && user.status !== "disabled") {
    await ctx.sql.tx(async (sql) => {
      // someone who never activated their account gets the activation link again
      if (user.status === "invited") await sendInvite(sql, ctx, user);
      else await sendReset(sql, ctx, user);
    });
  }
  return { ok: true };
}

type TokenRow = { hash: string; user_id: string; kind: "invite" | "reset" };

async function findToken(sql: Sql, ctx: Ctx, secret: unknown) {
  if (typeof secret !== "string" || !secret) throw new ApiError(404, "tokenInvalid");
  const token = await one<TokenRow>(
    sql,
    `select hash, user_id, kind from tokens where hash = ? and used_at is null and expires_at > ?`,
    [await sha256(secret), ctx.now.toISOString()],
  );
  const user = token && (await one<UserRow>(sql, `select * from users where id = ?`, [token.user_id]));
  if (!token || !user || user.status === "disabled") throw new ApiError(404, "tokenInvalid");
  return { token, user };
}

/** Who a link is for, so the page can greet them before they choose a password. */
export async function tokenInfo(ctx: Ctx, input: Input) {
  await limit(ctx, `token:${ctx.ip}`, ctx.demo ? 5000 : 60, 15);
  const { token, user } = await findToken(ctx.sql, ctx, input.token);
  return { kind: token.kind, email: user.email, firstName: user.first_name };
}

export function checkPassword(check: Check, key: string, email: string) {
  const raw = check.raw(key);
  const password = typeof raw === "string" ? raw : "";
  if (!password) check.fail(key, "required");
  else if (password.length < MIN_PASSWORD || password.toLowerCase() === email) {
    check.fail(key, "passwordShort");
  } else if (password.length > 200) check.fail(key, "tooLong");
  return password;
}

export async function setPassword(ctx: Ctx, input: Input): Promise<Me> {
  await limit(ctx, `token:${ctx.ip}`, ctx.demo ? 5000 : 60, 15);
  const { token, user } = await findToken(ctx.sql, ctx, input.token);
  const check = new Check(input);
  const password = checkPassword(check, "password", user.email);
  check.done();
  const hash = await hashPassword(password, ctx.passwordIterations);

  await ctx.sql.tx(async (sql) => {
    const now = ctx.now.toISOString();
    // the link works once
    const used = await sql.run(`update tokens set used_at = ? where hash = ? and used_at is null`, [
      now,
      token.hash,
    ]);
    if (!used) throw new ApiError(404, "tokenInvalid");
    await sql.run(`update users set password_hash = ?, status = 'active' where id = ?`, [hash, user.id]);
    // whoever was logged in with the old password no longer is
    await sql.run(`delete from sessions where user_id = ?`, [user.id]);
    if (user.status === "invited") {
      await notify(sql, ctx, "user.activated", { userId: user.id, name: fullName(user) });
    }
    await startSession(sql, ctx, user, false);
  });

  return { user: await toSessionUser(ctx.sql, { ...user, status: "active" }), demo: ctx.demo };
}

export async function changePassword(ctx: Ctx, input: Input) {
  const user = await requireUser(ctx);
  await limit(ctx, `password:${user.id}`, 10, 15);
  const current = typeof input.current === "string" ? input.current : "";
  if (!(await verifyPassword(current, user.password_hash))) throw new ApiError(403, "passwordWrong");
  const check = new Check(input);
  const password = checkPassword(check, "password", user.email);
  check.done();

  const hash = await hashPassword(password, ctx.passwordIterations);
  await ctx.sql.run(`update users set password_hash = ? where id = ?`, [hash, user.id]);
  // other devices are logged out; this one stays
  await ctx.sql.run(`delete from sessions where user_id = ? and hash <> ?`, [
    user.id,
    await sha256(ctx.session ?? ""),
  ]);
  return { ok: true };
}

/** Someone changing their own name and language. */
export async function updateProfile(ctx: Ctx, input: Input): Promise<Me> {
  const user = await requireUser(ctx);
  const check = new Check(input);
  const firstName = check.text("firstName", { max: 60 });
  const lastName = check.text("lastName", { max: 60 });
  const locale = isLocale(String(input.locale)) ? String(input.locale) : user.locale;
  // the weekly email of upcoming waves: left as it was unless given
  const weekly = typeof input.weeklyEmail === "boolean" ? Number(input.weeklyEmail) : user.weekly_email;
  check.done();
  await ctx.sql.run(
    `update users set first_name = ?, last_name = ?, locale = ?, weekly_email = ? where id = ?`,
    [firstName, lastName, locale, weekly, user.id],
  );
  return {
    user: await toSessionUser(ctx.sql, {
      ...user,
      first_name: firstName,
      last_name: lastName,
      locale,
      weekly_email: weekly,
    }),
    demo: ctx.demo,
  };
}
