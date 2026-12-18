import { isLocale } from "@/i18n/config";
import { isEmail, isVat, normaliseVat } from "@/lib/validation";
import { longDate, monthYear } from "../format";
import { checkPassword, sendInvite, sendReset } from "./accounts";
import {
  ApiError,
  Check,
  fullName,
  groupRef,
  notFound,
  requireAdmin,
  siteLink,
  type Ctx,
  type Input,
  type UserRow,
} from "./context";
import { hashPassword, newId } from "./crypto";
import { addDays, datesOutOfOrder, todayIn } from "./dates";
import { mailClient, type ClientTemplate } from "./mail";
import { isMarket, marketLanguages, marketNameIn } from "./markets";
import { cancelBookingRow, readQuestion } from "./portal";
import { priceOfQuestion } from "./pricing";
import { parseDates, parseDays, parseHours } from "./meetingSlots";
import { basePriceFor, getSettings, isTeamEmails, saveSettings } from "./settings";
import { one, type Sql } from "./sql";
import { allWaveRequests, approveWith, OTHER_MARKET, waitingRequest } from "./waveRequests";
import type {
  AdminBookingRow,
  AdminBookings,
  AdminClients,
  AdminDashboard,
  AdminEmail,
  AdminGroup,
  AdminNotification,
  AdminRequest,
  AdminRequests,
  AdminUser,
  AdminWaveDetail,
  AdminWaveRow,
  AdminWaves,
  ExportRow,
  GroupRef,
  GroupSuggestion,
  NotificationKind,
  RequestStatus,
  Settings,
} from "./types";
import {
  closeGap,
  countedBookings,
  getWave,
  loadBooking,
  logActivity,
  termsOf,
  toWave,
  totalOf,
  type BookingRow,
  type CountedBooking,
  type WaveRow,
} from "./waves";

// What the mainframe team can see and do. Every function starts by checking
// that the person asking is an admin.

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */
/** An https address, such as a Cal.com booking page. */
const isWebLink = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".");
  } catch {
    return false;
  }
};

const count = async (sql: Sql, query: string, args: string[] = []) =>
  (await one<{ count: number }>(sql, query, args))?.count ?? 0;

/** Waves with what has been booked in them. */
async function wavesWithTotals(sql: Sql, rows: WaveRow[], today: string): Promise<AdminWaveRow[]> {
  const bookings = await countedBookings(sql, `b.status = 'active'`);
  const byWave = new Map<string, CountedBooking[]>();
  for (const booking of bookings) {
    byWave.set(booking.wave_id, [...(byWave.get(booking.wave_id) ?? []), booking]);
  }
  return rows.map((row) => {
    const booked = byWave.get(row.id) ?? [];
    return {
      ...toWave(row, today),
      bookings: booked.length,
      questions: booked.reduce((sum, booking) => sum + booking.questions, 0),
      totalCents: booked.reduce((sum, booking) => sum + totalOf(booking), 0),
    };
  });
}

export async function dashboard(ctx: Ctx): Promise<AdminDashboard> {
  await requireAdmin(ctx);
  const { sql } = ctx;
  const today = todayIn(ctx.now);

  const upcoming = await wavesWithTotals(
    sql,
    await sql.all<WaveRow>(
      `select * from waves where status = 'published' and delivery_date >= ?
        order by questions_due, market`,
      [today],
    ),
    today,
  );
  const rows = await sql.all<{
    id: string;
    at: string;
    kind: NotificationKind;
    detail: string;
    read_at: string | null;
  }>(`select * from notifications order by at desc, rowid desc limit 40`);

  return {
    today,
    stats: {
      pendingRequests: await count(
        sql,
        `select count(*) as count from access_requests where status = 'pending'`,
      ),
      pendingWaveRequests: await count(sql, `select count(*) as count from wave_requests where status = 'new'`),
      pendingMeetings: await count(
        sql,
        `select count(*) as count from meeting_requests where status = 'pending'`,
      ),
      upcomingMeetings: await count(
        sql,
        `select count(*) as count from meeting_requests where status = 'booked' and starts_at >= ?`,
        [ctx.now.toISOString()],
      ),
      clients: await count(
        sql,
        `select count(*) as count from users where role = 'client' and status <> 'disabled'`,
      ),
      groups: await count(sql, `select count(*) as count from client_groups`),
      openWaves: upcoming.filter((wave) => wave.phase === "open").length,
      upcomingWaves: upcoming.length,
      bookings: upcoming.reduce((sum, wave) => sum + wave.bookings, 0),
      questions: upcoming.reduce((sum, wave) => sum + wave.questions, 0),
      bookedCents: upcoming.reduce((sum, wave) => sum + wave.totalCents, 0),
    },
    notifications: rows.map(
      (row): AdminNotification => ({
        id: row.id,
        at: row.at,
        kind: row.kind,
        detail: JSON.parse(row.detail) as Record<string, string>,
        read: row.read_at !== null,
      }),
    ),
    unread: await count(sql, `select count(*) as count from notifications where read_at is null`),
    deadlines: upcoming.filter(
      (wave) => wave.phase === "open" && wave.questionsDue <= addDays(today, 21),
    ),
  };
}

export async function readNotifications(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const now = ctx.now.toISOString();
  if (input.all === true) {
    await ctx.sql.run(`update notifications set read_at = ? where read_at is null`, [now]);
  } else {
    await ctx.sql.run(`update notifications set read_at = ? where id = ? and read_at is null`, [
      now,
      String(input.id),
    ]);
  }
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Access requests                                                     */
/* ------------------------------------------------------------------ */
type RequestRow = {
  id: string;
  first_name: string;
  last_name: string;
  company: string;
  email: string;
  vat: string;
  locale: string;
  status: RequestStatus;
  note: string;
  created_at: string;
  decided_at: string | null;
  decided_by: string | null;
};

// addresses at these domains say nothing about which company someone works for
const PUBLIC_DOMAINS = new Set(
  "gmail.com googlemail.com outlook.com hotmail.com live.com yahoo.com icloud.com me.com proton.me protonmail.com gmx.de gmx.net web.de aol.com mail.com yandex.com wp.pl o2.pl interia.pl libero.it orange.fr free.fr".split(
    " ",
  ),
);

const domainOf = (email: string) => email.slice(email.lastIndexOf("@") + 1).toLowerCase();

/** A company name reduced to what identifies it: "Northwind Foods GmbH" → "northwind foods". */
const companyKey = (name: string) =>
  name
    .toLowerCase()
    .replace(
      /\b(gmbh|ag|se|kg|ltd|limited|llc|inc|plc|sa|sas|sarl|srl|spa|bv|nv|ab|as|oy|sp z o o|s r o|a s|co|company|group|holding)\b/g,
      " ",
    )
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/**
 * Which existing groups a request probably belongs to: colleagues from one
 * company go into the same group, which is what their price depends on.
 */
async function suggester(sql: Sql) {
  const groups = await sql.all<{ id: string; name: string; vat: string }>(
    `select id, name, vat from client_groups order by name`,
  );
  const members = await sql.all<{ email: string; group_id: string }>(
    `select email, group_id from users where group_id is not null`,
  );
  return (request: { company: string; email: string; vat: string }): GroupSuggestion[] => {
    const found = new Map<string, GroupSuggestion>();
    const add = (group: GroupRef, reason: GroupSuggestion["reason"]) => {
      if (!found.has(group.id)) found.set(group.id, { group: { id: group.id, name: group.name }, reason });
    };
    const vat = normaliseVat(request.vat);
    const domain = domainOf(request.email);
    const company = companyKey(request.company);
    for (const group of groups) {
      if (vat && normaliseVat(group.vat) === vat) add(group, "vat");
    }
    if (!PUBLIC_DOMAINS.has(domain)) {
      for (const member of members) {
        const group = groups.find((candidate) => candidate.id === member.group_id);
        if (group && domainOf(member.email) === domain) add(group, "domain");
      }
    }
    for (const group of groups) {
      const key = companyKey(group.name);
      if (company && key && (key === company || key.includes(company) || company.includes(key))) {
        add(group, "name");
      }
    }
    return [...found.values()];
  };
}

export async function requests(ctx: Ctx): Promise<AdminRequests> {
  await requireAdmin(ctx);
  const { sql } = ctx;
  const rows = await sql.all<RequestRow & { decider_first: string | null; decider_last: string | null }>(
    `select r.*, u.first_name as decider_first, u.last_name as decider_last
       from access_requests r left join users u on u.id = r.decided_by
      order by (r.status = 'pending') desc, r.created_at desc limit 300`,
  );
  const suggest = await suggester(sql);
  return {
    requests: rows.map(
      (row): AdminRequest => ({
        id: row.id,
        firstName: row.first_name,
        lastName: row.last_name,
        company: row.company,
        email: row.email,
        vat: row.vat,
        locale: row.locale,
        status: row.status,
        note: row.note,
        createdAt: row.created_at,
        decidedAt: row.decided_at,
        decidedBy: row.decider_first
          ? fullName({ first_name: row.decider_first, last_name: row.decider_last ?? "" })
          : null,
        suggestions: row.status === "pending" ? suggest(row) : [],
      }),
    ),
    groups: await sql.all<GroupRef>(`select id, name from client_groups order by name`),
    waveRequests: await allWaveRequests(sql, ctx.now),
    today: todayIn(ctx.now),
    defaults: await getSettings(sql),
  };
}

async function createGroup(sql: Sql, ctx: Ctx, name: string, vat: string, notes = "") {
  const id = newId();
  await sql.run(`insert into client_groups (id, name, vat, notes, created_at) values (?, ?, ?, ?, ?)`, [
    id,
    name,
    vat,
    notes,
    ctx.now.toISOString(),
  ]);
  return id;
}

async function createUser(
  sql: Sql,
  ctx: Ctx,
  user: {
    email: string;
    firstName: string;
    lastName: string;
    role: "admin" | "client";
    groupId: string | null;
    locale: string;
  },
  /** a password's hash set by an admin: the account is ready at once, and no link is emailed */
  passwordHash: string | null = null,
) {
  if (await one(sql, `select id from users where email = ?`, [user.email])) {
    throw new ApiError(409, "emailTaken");
  }
  const row: UserRow = {
    id: newId(),
    email: user.email,
    first_name: user.firstName,
    last_name: user.lastName,
    role: user.role,
    status: passwordHash ? "active" : "invited",
    group_id: user.groupId,
    password_hash: passwordHash,
    locale: user.locale,
    created_at: ctx.now.toISOString(),
    last_login_at: null,
    weekly_email: 1,
  };
  await sql.run(
    `insert into users (id, email, first_name, last_name, role, status, group_id, password_hash, locale, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [row.id, row.email, row.first_name, row.last_name, row.role, row.status, row.group_id, row.password_hash, row.locale, row.created_at],
  );
  // without a password the account cannot be used until its owner chooses one
  if (!passwordHash) await sendInvite(sql, ctx, row);
  return row;
}

/**
 * Approves a request: the person gets an account in a client group – an
 * existing one (their colleagues') or a new one – and an activation link.
 */
export async function approveRequest(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const check = new Check(input);
  const groupId = typeof input.groupId === "string" && input.groupId ? input.groupId : null;
  const groupName = groupId ? "" : check.text("groupName", { min: 2, max: 120 });
  const groupVat = groupId ? "" : normaliseVat(check.text("groupVat", { min: 0, max: 40 }));
  check.done();

  await ctx.sql.tx(async (sql) => {
    const request = await one<RequestRow>(
      sql,
      `select * from access_requests where id = ? and status = 'pending'`,
      [String(input.id)],
    );
    if (!request) throw notFound();
    if (groupId && !(await groupRef(sql, groupId))) throw notFound();

    const user = await createUser(sql, ctx, {
      email: request.email,
      firstName: request.first_name,
      lastName: request.last_name,
      role: "client",
      groupId: groupId ?? (await createGroup(sql, ctx, groupName, groupVat)),
      locale: request.locale,
    });
    const now = ctx.now.toISOString();
    await sql.run(
      `update access_requests set status = 'approved', decided_at = ?, decided_by = ?, user_id = ?
        where id = ?`,
      [now, admin.id, user.id, request.id],
    );
    await resolveNotification(sql, now, request.id);
  });
  return { ok: true };
}

/** A decided request no longer needs attention on the dashboard. */
const resolveNotification = (sql: Sql, now: string, requestId: string) =>
  sql.run(
    `update notifications set read_at = ?
      where kind = 'request.new' and read_at is null and detail like ?`,
    [now, `%"requestId":"${requestId}"%`],
  );

export async function rejectRequest(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const check = new Check(input);
  const note = check.lines("note", { max: 1000 });
  check.done();

  await ctx.sql.tx(async (sql) => {
    const request = await one<RequestRow>(
      sql,
      `select * from access_requests where id = ? and status = 'pending'`,
      [String(input.id)],
    );
    if (!request) throw notFound();
    const now = ctx.now.toISOString();
    await sql.run(
      `update access_requests set status = 'rejected', note = ?, decided_at = ?, decided_by = ?
        where id = ?`,
      [note, now, admin.id, request.id],
    );
    await resolveNotification(sql, now, request.id);
    if (input.notify === true) {
      await mailClient(sql, ctx, request, "declined", { company: request.company }, note ? [note] : []);
    }
  });
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Clients: users and their groups                                     */
/* ------------------------------------------------------------------ */
export async function clients(ctx: Ctx): Promise<AdminClients> {
  const admin = await requireAdmin(ctx);
  const { sql } = ctx;
  const users = await sql.all<UserRow & { group_name: string | null }>(
    `select u.*, g.name as group_name from users u left join client_groups g on g.id = u.group_id
      order by u.role, g.name, u.first_name, u.last_name`,
  );
  const groups = await sql.all<{
    id: string;
    name: string;
    vat: string;
    notes: string;
    created_at: string;
    members: number;
  }>(
    `select g.*, (select count(*) from users u where u.group_id = g.id) as members
       from client_groups g order by g.name`,
  );
  const bookings = await countedBookings(sql, `b.status = 'active'`);

  return {
    me: admin.id,
    users: users.map(
      (user): AdminUser => ({
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        status: user.status,
        locale: user.locale,
        group: user.group_id ? { id: user.group_id, name: user.group_name ?? "" } : null,
        createdAt: user.created_at,
        lastLoginAt: user.last_login_at,
      }),
    ),
    groups: groups.map((group): AdminGroup => {
      const booked = bookings.filter((booking) => booking.group_id === group.id);
      return {
        id: group.id,
        name: group.name,
        vat: group.vat,
        notes: group.notes,
        createdAt: group.created_at,
        members: group.members,
        bookings: booked.length,
        questions: booked.reduce((sum, booking) => sum + booking.questions, 0),
        totalCents: booked.reduce((sum, booking) => sum + totalOf(booking), 0),
      };
    }),
  };
}

function readUser(input: Input, check: Check) {
  const role = check.oneOf("role", ["client", "admin"] as const);
  const groupId = typeof input.groupId === "string" && input.groupId ? input.groupId : null;
  // a client belongs to a group; an admin to none
  if (role === "client" && !groupId) check.fail("groupId", "required");
  return {
    firstName: check.text("firstName", { max: 60 }),
    lastName: check.text("lastName", { max: 60 }),
    role,
    groupId: role === "client" ? groupId : null,
    locale: isLocale(String(input.locale)) ? String(input.locale) : "en",
  };
}

/** A password an admin typed for someone, if any (the same rules as everywhere). */
async function adminPassword(ctx: Ctx, input: Input, check: Check, email: string) {
  if (typeof input.password !== "string" || !input.password) return null;
  const password = checkPassword(check, "password", email);
  return check.errors.password ? null : hashPassword(password, ctx.passwordIterations);
}

/**
 * Sets up an account by hand, without a request: with an activation link
 * emailed, or, when the admin types a password, ready at once with no email.
 */
export async function createUserByAdmin(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const check = new Check(input);
  const email = check.email("email");
  const user = readUser(input, check);
  const hash = await adminPassword(ctx, input, check, email);
  check.done();
  await ctx.sql.tx(async (sql) => {
    if (user.groupId && !(await groupRef(sql, user.groupId))) throw notFound();
    await createUser(sql, ctx, { email, ...user }, hash);
  });
  return { ok: true, emailed: !hash };
}

export async function updateUser(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const check = new Check(input);
  const next = readUser(input, check);
  const disabled = input.disabled === true;
  // a new password, if the admin typed one (checked against the account's own address)
  const current = await one<UserRow>(ctx.sql, `select email from users where id = ?`, [String(input.id)]);
  const hash = current ? await adminPassword(ctx, input, check, current.email) : null;
  check.done();

  await ctx.sql.tx(async (sql) => {
    const user = await one<UserRow>(sql, `select * from users where id = ?`, [String(input.id)]);
    if (!user) throw notFound();
    // an admin cannot lock themselves out
    if (user.id === admin.id && (disabled || next.role !== "admin")) {
      throw new ApiError(409, "ownAccount");
    }
    if (next.groupId && !(await groupRef(sql, next.groupId))) throw notFound();
    const status = disabled ? "disabled" : hash || user.password_hash ? "active" : "invited";
    await sql.run(
      `update users set first_name = ?, last_name = ?, role = ?, group_id = ?, locale = ?, status = ?
        where id = ?`,
      [next.firstName, next.lastName, next.role, next.groupId, next.locale, status, user.id],
    );
    if (hash) {
      await sql.run(`update users set password_hash = ? where id = ?`, [hash, user.id]);
      // links emailed before no longer work; the person's other sessions end (not one's own)
      await sql.run(`update tokens set used_at = ? where user_id = ? and used_at is null`, [
        ctx.now.toISOString(),
        user.id,
      ]);
      if (user.id !== admin.id) await sql.run(`delete from sessions where user_id = ?`, [user.id]);
    }
    if (disabled) await sql.run(`delete from sessions where user_id = ?`, [user.id]);
  });
  return { ok: true };
}

/** Sends the activation link again, or a password reset link to an active user. */
export async function sendAccessLink(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  await ctx.sql.tx(async (sql) => {
    const user = await one<UserRow>(sql, `select * from users where id = ?`, [String(input.id)]);
    if (!user || user.status === "disabled") throw notFound();
    if (user.status === "invited") await sendInvite(sql, ctx, user);
    else await sendReset(sql, ctx, user);
  });
  return { ok: true };
}

function readGroup(input: Input, check: Check) {
  const vat = normaliseVat(check.text("vat", { min: 0, max: 40 }));
  if (vat && !isVat(vat)) check.fail("vat", "vat");
  return {
    name: check.text("name", { min: 2, max: 120 }),
    vat,
    notes: check.lines("notes", { max: 2000 }),
  };
}

export async function createGroupByAdmin(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const check = new Check(input);
  const group = readGroup(input, check);
  check.done();
  return { id: await createGroup(ctx.sql, ctx, group.name, group.vat, group.notes) };
}

export async function updateGroup(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const check = new Check(input);
  const group = readGroup(input, check);
  check.done();
  const changed = await ctx.sql.run(
    `update client_groups set name = ?, vat = ?, notes = ? where id = ?`,
    [group.name, group.vat, group.notes, String(input.id)],
  );
  if (!changed) throw notFound();
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Waves                                                               */
/* ------------------------------------------------------------------ */
export async function waves(ctx: Ctx): Promise<AdminWaves> {
  await requireAdmin(ctx);
  const today = todayIn(ctx.now);
  const rows = await ctx.sql.all<WaveRow>(`select * from waves order by fieldwork_start, market`);
  return {
    today,
    waves: await wavesWithTotals(ctx.sql, rows, today),
    defaults: await getSettings(ctx.sql),
  };
}

/**
 * A wave's fields. With `marketPrice`, an empty base price is allowed: each
 * market's own base price is used (see createWaves).
 */
function readWave(input: Input, check: Check, { marketPrice = false } = {}) {
  const noBase = input.basePriceCents === null || input.basePriceCents === "" || input.basePriceCents === undefined;
  const wave = {
    type: check.oneOf("type", ["standard", "free"] as const),
    status: check.oneOf("status", ["published", "draft", "cancelled"] as const),
    questionsDue: check.day("questionsDue"),
    fieldworkStart: check.day("fieldworkStart"),
    fieldworkEnd: check.day("fieldworkEnd"),
    deliveryDate: check.day("deliveryDate"),
    sampleSize: check.int("sampleSize", { min: 1, max: 1_000_000 }),
    basePriceCents: marketPrice && noBase ? null : check.int("basePriceCents"),
    includedQuestions: check.int("includedQuestions", { min: 1, max: 100 }),
    extraPriceCents: check.int("extraPriceCents"),
    maxQuestions:
      input.maxQuestions === null || input.maxQuestions === "" || input.maxQuestions === undefined
        ? null
        : check.int("maxQuestions", { min: 1, max: 100 }),
    notes: check.lines("notes", { max: 2000 }),
  };
  // each date must come after the one before it
  if (!Object.keys(check.errors).length) {
    const wrong = datesOutOfOrder(wave);
    if (wrong) check.fail(wrong, "order");
  }
  return wave;
}

const WAVE_COLUMNS = `type = ?, status = ?, questions_due = ?, fieldwork_start = ?, fieldwork_end = ?,
  delivery_date = ?, sample_size = ?, base_price_cents = ?, included_questions = ?,
  extra_price_cents = ?, max_questions = ?, notes = ?`;

const waveValues = (wave: ReturnType<typeof readWave> & { basePriceCents: number }) => [
  wave.type,
  wave.status,
  wave.questionsDue,
  wave.fieldworkStart,
  wave.fieldworkEnd,
  wave.deliveryDate,
  wave.sampleSize,
  wave.basePriceCents,
  wave.includedQuestions,
  wave.extraPriceCents,
  wave.maxQuestions,
  wave.notes,
];

function readLanguages(input: Input, check: Check, fallback: string[]) {
  if (input.languages === undefined) return fallback;
  const codes = String(input.languages)
    .toLowerCase()
    .split(/[,\s]+/)
    .filter(Boolean);
  if (!codes.length || codes.some((code) => !/^[a-z]{2,3}$/.test(code))) {
    check.fail("languages", "languages");
  }
  return codes;
}

/**
 * Creates the same wave in one or several markets. Without a base price,
 * each market gets its own (Settings → prices per market).
 */
export async function createWaves(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const check = new Check(input);
  const markets = Array.isArray(input.markets) ? [...new Set(input.markets)].filter(isMarket) : [];
  if (!markets.length) check.fail("markets", "required");
  const wave = readWave(input, check, { marketPrice: true });
  check.done();
  const settings = await getSettings(ctx.sql);

  let ids: string[] = [];
  await ctx.sql.tx(async (sql) => {
    ids = await insertWaves(sql, ctx, markets, wave, settings);
  });
  return { ids };
}

async function insertWaves(
  sql: Sql,
  ctx: Ctx,
  markets: string[],
  wave: ReturnType<typeof readWave>,
  settings: Settings,
) {
  const ids: string[] = [];
  for (const market of markets) {
    const id = newId();
    ids.push(id);
    const basePriceCents = wave.basePriceCents ?? (wave.type === "free" ? 0 : basePriceFor(market, settings));
    await sql.run(
      `insert into waves (id, market, languages, created_at, type, status, questions_due,
         fieldwork_start, fieldwork_end, delivery_date, sample_size, base_price_cents,
         included_questions, extra_price_cents, max_questions, notes)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, market, marketLanguages(market).join(","), ctx.now.toISOString(), ...waveValues({ ...wave, basePriceCents })],
    );
  }
  return ids;
}

/**
 * Approves a client's wave request by scheduling its wave: the wave's fields
 * as for createWaves (published), in the request's market (or, for "another
 * market", the markets ticked), and { email, note } for telling the client.
 * The request then links to the wave, and the client's dashboard shows it
 * approved.
 */
export async function approveWaveRequest(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const request = await waitingRequest(ctx.sql, input.requestId);
  // a wave that answers a request is for booking straight away
  const fields = { ...input, status: "published" };
  const check = new Check(fields);
  const ticked = Array.isArray(input.markets) ? [...new Set(input.markets)].filter(isMarket) : [];
  const markets = request.market === OTHER_MARKET ? ticked : [request.market];
  if (!markets.length) check.fail("markets", "required");
  const wave = readWave(fields, check, { marketPrice: true });
  const note = check.lines("note", { max: 1000 });
  check.done();
  const settings = await getSettings(ctx.sql);

  let ids: string[] = [];
  await ctx.sql.tx(async (sql) => {
    ids = await insertWaves(sql, ctx, markets, wave, settings);
    await approveWith(
      sql,
      ctx,
      admin.id,
      request.id,
      { id: ids[0], market: markets[0], fieldwork_start: wave.fieldworkStart },
      { email: input.email === true, note },
    );
  });
  return { ids };
}

export async function updateWave(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const existing = await getWave(ctx.sql, input.id);
  if (!existing) throw notFound();
  const check = new Check(input);
  const wave = readWave(input, check);
  const languages = readLanguages(input, check, existing.languages.split(","));
  check.done();
  let emailed = 0;
  await ctx.sql.tx(async (sql) => {
    await sql.run(`update waves set ${WAVE_COLUMNS}, languages = ? where id = ?`, [
      // a changed wave always has a base price (readWave requires one here)
      ...waveValues({ ...wave, basePriceCents: wave.basePriceCents ?? existing.base_price_cents }),
      languages.join(","),
      existing.id,
    ]);

    // The teams that booked the wave are told when it is called off, or
    // when its dates move (they plan around them).
    const changed: WaveRow = {
      ...existing,
      status: wave.status,
      questions_due: wave.questionsDue,
      fieldwork_start: wave.fieldworkStart,
      fieldwork_end: wave.fieldworkEnd,
      delivery_date: wave.deliveryDate,
    };
    const datesMoved =
      wave.questionsDue !== existing.questions_due ||
      wave.fieldworkStart !== existing.fieldwork_start ||
      wave.fieldworkEnd !== existing.fieldwork_end ||
      wave.deliveryDate !== existing.delivery_date;
    if (wave.status === "cancelled" && existing.status !== "cancelled") {
      emailed = await mailBookedTeams(sql, ctx, changed, "waveCancelled", () => ({}));
    } else if (wave.status !== "cancelled" && datesMoved) {
      emailed = await mailBookedTeams(sql, ctx, changed, "waveChanged", (locale) => ({
        due: longDate(wave.questionsDue, locale),
        fieldwork: `${longDate(wave.fieldworkStart, locale)} – ${longDate(wave.fieldworkEnd, locale)}`,
        delivery: longDate(wave.deliveryDate, locale),
      }));
    }
  });
  return { ok: true, emailed };
}

/**
 * Emails everyone in the groups that have an active booking of a wave, in
 * their language; returns how many people were written to.
 */
async function mailBookedTeams(
  sql: Sql,
  ctx: Ctx,
  wave: WaveRow,
  template: ClientTemplate,
  extra: (locale: string) => Record<string, string>,
) {
  const members = await sql.all<UserRow>(
    `select distinct u.* from users u join bookings b on b.group_id = u.group_id
      where b.wave_id = ? and b.status = 'active' and u.status = 'active'`,
    [wave.id],
  );
  for (const member of members) {
    await mailClient(sql, ctx, member, template, {
      country: marketNameIn(wave.market, member.locale),
      month: monthYear(wave.fieldwork_start, member.locale),
      link: `${siteLink(ctx, member.locale, "portal/")}?view=wave&id=${wave.id}`,
      ...extra(member.locale),
    });
  }
  return members.length;
}

/** A wave that was ever booked is kept (cancel it instead), so nothing booked disappears. */
export async function deleteWave(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const id = String(input.id);
  await ctx.sql.tx(async (sql) => {
    if (await count(sql, `select count(*) as count from bookings where wave_id = ?`, [id])) {
      throw new ApiError(409, "waveBooked");
    }
    if (!(await sql.run(`delete from waves where id = ?`, [id]))) throw notFound();
  });
  return { ok: true };
}

export async function waveDetail(ctx: Ctx, input: Input): Promise<AdminWaveDetail> {
  await requireAdmin(ctx);
  const { sql } = ctx;
  const today = todayIn(ctx.now);
  const wave = await getWave(sql, input.id);
  if (!wave) throw notFound();
  const rows = await sql.all<BookingRow & { group_name: string }>(
    `select b.*, g.name as group_name from bookings b join client_groups g on g.id = b.group_id
      where b.wave_id = ? order by (b.status = 'active') desc, b.created_at`,
    [wave.id],
  );
  const bookings = [];
  for (const row of rows) {
    bookings.push({
      ...(await loadBooking(sql, row, null)),
      group: { id: row.group_id, name: row.group_name },
      cancelledAt: row.cancelled_at,
    });
  }
  return { today, wave: toWave(wave, today), bookings };
}

/* ------------------------------------------------------------------ */
/* Bookings and questions                                              */
/* ------------------------------------------------------------------ */
type AdminQuestion = { id: string; position: number; booking_id: string };

const anyQuestion = async (sql: Sql, id: unknown) => {
  const question = await one<AdminQuestion>(
    sql,
    `select id, position, booking_id from questions where id = ?`,
    [String(id)],
  );
  if (!question) throw notFound();
  return question;
};

/** An admin can correct any question, also after the client's deadline. */
export async function updateQuestionByAdmin(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const check = new Check(input);
  const next = readQuestion(input, check, { instructions: false });
  check.done();
  await ctx.sql.tx(async (sql) => {
    const question = await anyQuestion(sql, input.id);
    await sql.run(
      `update questions set text = ?, answers = ?, text_en = ?, updated_at = ?, updated_by = ?
        where id = ?`,
      [next.text, next.answers, next.instructions, ctx.now.toISOString(), admin.id, question.id],
    );
    await logActivity(sql, ctx, admin.id, question.booking_id, "question.updated", {
      position: question.position,
    });
  });
  return { ok: true };
}

export async function deleteQuestionByAdmin(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  await ctx.sql.tx(async (sql) => {
    const question = await anyQuestion(sql, input.id);
    const left = await count(sql, `select count(*) as count from questions where booking_id = ?`, [
      question.booking_id,
    ]);
    if (left <= 1) throw new ApiError(409, "lastQuestion");
    await sql.run(`delete from questions where id = ?`, [question.id]);
    await closeGap(sql, question.booking_id, question.position);
    await logActivity(sql, ctx, admin.id, question.booking_id, "question.removed", {
      position: question.position,
    });
  });
  return { ok: true };
}

/**
 * The mainframe team cancels a client's booking. Everyone in the client's
 * group is told by email, in their language, with the admin's message if
 * there is one (answers go to EMAIL_REPLY_TO, the team's inbox).
 */
export async function cancelBookingByAdmin(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const check = new Check(input);
  const note = check.lines("note", { max: 1000 });
  check.done();
  await ctx.sql.tx(async (sql) => {
    const booking = await one<BookingRow>(
      sql,
      `select * from bookings where id = ? and status = 'active'`,
      [String(input.id)],
    );
    if (!booking) throw notFound();
    await cancelBookingRow(sql, ctx, booking, admin);

    const wave = await one<{ id: string; market: string; fieldwork_start: string }>(
      sql,
      `select id, market, fieldwork_start from waves where id = ?`,
      [booking.wave_id],
    );
    const team = await sql.all<UserRow>(
      `select * from users where group_id = ? and status = 'active'`,
      [booking.group_id],
    );
    for (const member of wave ? team : []) {
      await mailClient(sql, ctx, member, "cancelledByTeam", {
        country: marketNameIn(wave!.market, member.locale),
        month: monthYear(wave!.fieldwork_start, member.locale),
        note,
        link: `${siteLink(ctx, member.locale, "portal/")}?view=wave&id=${wave!.id}`,
      });
    }
  });
  return { ok: true };
}

/** Every booking, and every question of the active ones as spreadsheet rows. */
export async function bookings(ctx: Ctx): Promise<AdminBookings> {
  await requireAdmin(ctx);
  const { sql } = ctx;
  const today = todayIn(ctx.now);
  const rows = await sql.all<
    CountedBooking & { group_name: string; first_name: string; last_name: string }
  >(
    `select b.*, g.name as group_name, u.first_name, u.last_name,
            (select count(*) from questions q where q.booking_id = b.id) as questions
       from bookings b
       join client_groups g on g.id = b.group_id
       join users u on u.id = b.created_by
      order by b.created_at desc`,
  );
  const waveRows = await sql.all<WaveRow>(`select * from waves`);
  const waveById = new Map(waveRows.map((row) => [row.id, toWave(row, today)]));

  const list: AdminBookingRow[] = [];
  for (const row of rows) {
    const wave = waveById.get(row.wave_id);
    if (!wave) continue;
    list.push({
      id: row.id,
      status: row.status,
      createdAt: row.created_at,
      reference: row.reference,
      wave: {
        id: wave.id,
        market: wave.market,
        type: wave.type,
        questionsDue: wave.questionsDue,
        fieldworkStart: wave.fieldworkStart,
        phase: wave.phase,
      },
      group: { id: row.group_id, name: row.group_name },
      by: { id: row.created_by, name: fullName(row) },
      questions: row.questions,
      totalCents: row.status === "active" ? totalOf(row) : 0,
    });
  }

  const questions = await sql.all<{
    booking_id: string;
    position: number;
    text: string;
    answers: string;
    text_en: string;
    created_at: string;
    first_name: string;
    last_name: string;
  }>(
    `select q.booking_id, q.position, q.text, q.answers, q.text_en, q.created_at,
            u.first_name, u.last_name
       from questions q
       join bookings b on b.id = q.booking_id and b.status = 'active'
       join users u on u.id = q.created_by
      order by q.booking_id, q.position`,
  );
  const bookingById = new Map(rows.map((row) => [row.id, row]));
  const exported: ExportRow[] = [];
  for (const question of questions) {
    const booking = bookingById.get(question.booking_id);
    const wave = booking && waveById.get(booking.wave_id);
    if (!booking || !wave) continue;
    exported.push({
      market: wave.market,
      type: wave.type,
      questionsDue: wave.questionsDue,
      fieldworkStart: wave.fieldworkStart,
      fieldworkEnd: wave.fieldworkEnd,
      deliveryDate: wave.deliveryDate,
      group: booking.group_name,
      reference: booking.reference,
      position: question.position,
      text: question.text,
      answers: question.answers,
      instructions: question.text_en,
      addedBy: fullName(question),
      addedAt: question.created_at,
      priceCents: priceOfQuestion(termsOf(booking), question.position),
    });
  }
  exported.sort(
    (a, b) =>
      a.fieldworkStart.localeCompare(b.fieldworkStart) ||
      a.market.localeCompare(b.market) ||
      a.group.localeCompare(b.group) ||
      a.position - b.position,
  );

  return { today, bookings: list, rows: exported };
}

/* ------------------------------------------------------------------ */
/* Emails and settings                                                 */
/* ------------------------------------------------------------------ */
export async function emails(ctx: Ctx): Promise<{ emails: AdminEmail[]; delivering: boolean }> {
  await requireAdmin(ctx);
  return { emails: await listEmails(ctx.sql, 300), delivering: ctx.deliver !== null };
}

export async function listEmails(sql: Sql, max: number): Promise<AdminEmail[]> {
  // the designed versions stay behind (about 12 KB each): one is fetched when it is opened
  const rows = await sql.all<{
    id: string;
    at: string;
    to_addr: string;
    subject: string;
    body: string;
    kind: string;
    status: AdminEmail["status"];
    error: string;
    bcc: string;
    designed: number;
  }>(
    `select id, at, to_addr, subject, body, kind, status, error, bcc, html <> '' as designed
       from emails order by at desc, rowid desc limit ?`,
    [max],
  );
  return rows.map((row) => ({
    id: row.id,
    at: row.at,
    to: row.to_addr,
    subject: row.subject,
    body: row.body,
    kind: row.kind,
    status: row.status,
    error: row.error,
    bcc: row.bcc,
    designed: Boolean(row.designed),
  }));
}

/**
 * Deletes emails from the admin's list (and from the database). What was
 * sent stays in the recipients' inboxes. At most 500 at a time.
 */
export async function deleteEmails(ctx: Ctx, input: Input): Promise<{ deleted: number }> {
  await requireAdmin(ctx);
  const ids = Array.isArray(input.ids)
    ? [...new Set(input.ids.filter((id): id is string => typeof id === "string" && id.length <= 64))]
    : [];
  if (!ids.length || ids.length > 500) throw new ApiError(422, "invalid");
  let deleted = 0;
  await ctx.sql.tx(async (sql) => {
    for (let start = 0; start < ids.length; start += 100) {
      const chunk = ids.slice(start, start + 100);
      deleted += await sql.run(`delete from emails where id in (${chunk.map(() => "?").join(", ")})`, chunk);
    }
  });
  return { deleted };
}

/** One email's designed version, as it was sent. */
export async function emailDesign(ctx: Ctx, input: Input): Promise<{ html: string }> {
  await requireAdmin(ctx);
  const email = await one<{ html: string }>(ctx.sql, `select html from emails where id = ?`, [String(input.id ?? "")]);
  if (!email?.html) throw notFound();
  return { html: email.html };
}

export async function settings(ctx: Ctx): Promise<Settings> {
  await requireAdmin(ctx);
  return getSettings(ctx.sql);
}

/**
 * Base prices by market, in cents: { "at": 53000, … }. A market left out
 * (or empty) costs the general base price. Errors are "marketPrices.<code>".
 */
function readMarketPrices(input: Input, check: Check): Record<string, number> {
  const raw = input.marketPrices;
  if (raw === undefined || raw === null) return {};
  if (typeof raw !== "object" || Array.isArray(raw)) {
    check.fail("marketPrices", "option");
    return {};
  }
  const prices: Record<string, number> = {};
  for (const [code, value] of Object.entries(raw as Input)) {
    if (value === "" || value === null || value === undefined) continue;
    const cents = typeof value === "number" ? value : Number(value);
    if (!isMarket(code) || !Number.isInteger(cents) || cents < 0 || cents > 10_000_000) {
      check.fail(`marketPrices.${code}`, "amount");
      continue;
    }
    prices[code] = cents;
  }
  return prices;
}

export async function updateSettings(ctx: Ctx, input: Input): Promise<Settings> {
  await requireAdmin(ctx);
  // a settings page loaded before a setting existed does not send it: it keeps its value
  const current = await getSettings(ctx.sql);
  if (input.bccEmail === undefined) input.bccEmail = current.bccEmail;
  if (input.weeklyEmail === undefined) input.weeklyEmail = current.weeklyEmail;
  if (input.teamEmails === undefined) input.teamEmails = current.teamEmails;
  const check = new Check(input);
  if (!isTeamEmails(input.teamEmails)) check.fail("teamEmails", "option");
  const next: Settings = {
    basePriceCents: check.int("basePriceCents"),
    includedQuestions: check.int("includedQuestions", { min: 1, max: 100 }),
    extraPriceCents: check.int("extraPriceCents"),
    freeQuestions: check.int("freeQuestions", { min: 1, max: 100 }),
    marketPrices: readMarketPrices(input, check),
    sampleSize: check.int("sampleSize", { min: 1, max: 1_000_000 }),
    notifyEmails: check.text("notifyEmails", { min: 0, max: 500 }),
    teamEmails: isTeamEmails(input.teamEmails) ? input.teamEmails : "weekdays",
    bccEmail: check.text("bccEmail", { min: 0, max: 254 }).toLowerCase(),
    weeklyEmail: check.bool("weeklyEmail"),
    meetingLink: check.text("meetingLink", { min: 0, max: 300 }),
    meetingDays: check.text("meetingDays", { min: 0, max: 40 }),
    meetingHours: check.text("meetingHours", { min: 0, max: 200 }),
    meetingMinutes: check.int("meetingMinutes", { min: 10, max: 240 }),
    meetingNoticeHours: check.int("meetingNoticeHours", { min: 0, max: 24 * 30 }),
    meetingWeeksAhead: check.int("meetingWeeksAhead", { min: 1, max: 52 }),
    meetingClosedDates: check.text("meetingClosedDates", { min: 0, max: 2000 }),
  };
  const addresses = next.notifyEmails.split(/[,;\s]+/).filter(Boolean);
  if (addresses.some((address) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))) {
    check.fail("notifyEmails", "email");
  }
  if (next.bccEmail && !isEmail(next.bccEmail)) check.fail("bccEmail", "email");
  // an outside booking page must be a web address the visitor's browser can open
  if (next.meetingLink && !isWebLink(next.meetingLink)) check.fail("meetingLink", "link");
  // no days means no meetings can be booked online, which is allowed
  const days = [...parseDays(next.meetingDays)].sort();
  const hours = next.meetingHours.trim() ? parseHours(next.meetingHours) : [];
  if (hours === null) check.fail("meetingHours", "hours");
  const closed = parseDates(next.meetingClosedDates);
  if (closed === null) check.fail("meetingClosedDates", "date");
  check.done();
  next.notifyEmails = addresses.join(", ");
  next.meetingDays = days.join(",");
  next.meetingHours = (hours ?? [])
    .map((range) => range.map((minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`).join("-"))
    .join(", ");
  next.meetingClosedDates = [...new Set(closed ?? [])].sort().join(", ");
  await saveSettings(ctx.sql, next);
  return next;
}
