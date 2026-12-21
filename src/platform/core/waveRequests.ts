import { fill, getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { longDate, money, monthYear } from "../format";
import {
  ApiError,
  Check,
  fullName,
  limit,
  notFound,
  requireAdmin,
  requireClient,
  siteLink,
  type Ctx,
  type Input,
} from "./context";
import { newId } from "./crypto";
import { addDays, addWorkingDays, monthStart, todayIn } from "./dates";
import { mailClient, mailTeam } from "./mail";
import { isMarket, marketName, marketNameIn } from "./markets";
import { getSettings, termsFor } from "./settings";
import { one, type Sql } from "./sql";
import type { AdminWaveRequest, WaveRequest } from "./types";
import { notify } from "./waves";

// "Request a wave" (Ray, December 2026): a client whose market has no wave
// scheduled asks for one, with the date they would like it to start and at
// the standard price, which the form shows. It waits for the team's approval
// and shows so on the client's dashboard. The team approves it by scheduling
// the wave (the other dates, fieldwork and delivery, are the team's to set),
// or with a wave already open in that market; or declines it. The client can
// be emailed the answer: the team's message, and a link to the wave. The
// message is kept, and shown with the request on the client's dashboard.
// While it waits, the client who asked can withdraw it (December 21).

/** How far ahead a wave can be requested, in months after this one. */
export const MONTHS_AHEAD = 12;

/** The earliest start a client can ask for, in working days after the day they ask. */
export const NOTICE_WORKING_DAYS = 2;

/** "Another market": the note then says which. */
export const OTHER_MARKET = "other";

type Row = {
  id: string;
  group_id: string;
  user_id: string;
  market: string;
  month: string;
  note: string;
  status: "new" | "done";
  created_at: string;
  handled_at: string | null;
  start_date: string | null;
  base_price_cents: number | null;
  included_questions: number | null;
  extra_price_cents: number | null;
  outcome: string;
  wave_id: string | null;
  answer: string;
  wave_start: string | null;
  first_name: string;
  last_name: string;
  email: string;
  locale: string;
  user_status: string;
  group_name: string;
  handler_first: string | null;
  handler_last: string | null;
};

const SELECT = `
  select r.*, u.first_name, u.last_name, u.email, u.locale, u.status as user_status, g.name as group_name,
         h.first_name as handler_first, h.last_name as handler_last, w.fieldwork_start as wave_start
    from wave_requests r
    join users u on u.id = r.user_id
    join client_groups g on g.id = r.group_id
    left join users h on h.id = r.handled_by
    left join waves w on w.id = r.wave_id and w.status = 'published'`;

const toRequest = (row: Row): WaveRequest => ({
  id: row.id,
  market: row.market,
  month: row.month,
  startDate: row.start_date,
  note: row.note,
  status: row.status,
  outcome:
    row.status === "done" && (row.outcome === "approved" || row.outcome === "declined" || row.outcome === "withdrawn")
      ? row.outcome
      : null,
  answer: row.status === "done" ? (row.answer ?? "") : "",
  quote:
    row.base_price_cents === null
      ? null
      : {
          basePriceCents: row.base_price_cents,
          includedQuestions: row.included_questions ?? 0,
          extraPriceCents: row.extra_price_cents ?? 0,
        },
  wave: row.wave_id && row.wave_start ? { id: row.wave_id, fieldworkStart: row.wave_start } : null,
  by: { id: row.user_id, name: fullName(row) },
  createdAt: row.created_at,
});

/**
 * The start dates a wave can be requested for: from two working days after
 * today (Ray: "not sooner than 2 working days after it's requested") to the
 * end of the twelfth month ahead.
 */
export function requestableStarts(now: Date) {
  const today = todayIn(now);
  return {
    earliest: addWorkingDays(today, NOTICE_WORKING_DAYS),
    latest: addDays(monthStart(today, MONTHS_AHEAD + 1), -1),
  };
}

/** A team's requests: the open ones, and those answered in the last 90 days. */
export async function teamWaveRequests(sql: Sql, groupId: string, now: Date): Promise<WaveRequest[]> {
  const since = new Date(now.getTime() - 90 * 86_400_000).toISOString();
  const rows = await sql.all<Row>(
    `${SELECT}
      where r.group_id = ? and (r.status = 'new' or r.handled_at >= ?)
      order by r.created_at desc limit 20`,
    [groupId, since],
  );
  return rows.map(toRequest);
}

export type OpenWave = { id: string; market: string; fieldwork_start: string };

/** Published waves whose questions can still be sent, soonest first. */
const openWaves = (sql: Sql, now: Date) =>
  sql.all<OpenWave>(
    `select id, market, fieldwork_start from waves
      where status = 'published' and questions_due >= ?
      order by fieldwork_start`,
    [todayIn(now)],
  );

/** The wave that answers a request, if one is open: in its month, or else the soonest in its market. */
const waveFor = (waves: OpenWave[], request: { market: string; month: string }) => {
  const inMarket = waves.filter((wave) => wave.market === request.market);
  return inMarket.find((wave) => wave.fieldwork_start.startsWith(request.month)) ?? inMarket[0] ?? null;
};

export async function allWaveRequests(sql: Sql, now: Date): Promise<AdminWaveRequest[]> {
  const rows = await sql.all<Row>(`${SELECT} order by (r.status = 'new') desc, r.created_at desc limit 300`);
  const waves = await openWaves(sql, now);
  return rows.map((row) => {
    const wave = row.status === "new" ? waveFor(waves, row) : null;
    return {
      ...toRequest(row),
      group: { id: row.group_id, name: row.group_name },
      email: row.email,
      handledAt: row.handled_at,
      handledBy: row.handler_first ? fullName({ first_name: row.handler_first, last_name: row.handler_last ?? "" }) : null,
      openWave: wave && { id: wave.id, fieldworkStart: wave.fieldwork_start },
    };
  });
}

/** A client asks for a wave: { market, startDate, note }. */
export async function requestWave(ctx: Ctx, input: Input): Promise<{ waveRequests: WaveRequest[] }> {
  const user = await requireClient(ctx);
  const check = new Check(input);
  const market = isMarket(input.market) || input.market === OTHER_MARKET ? (input.market as string) : "";
  if (!market) check.fail("market", input.market ? "option" : "required");
  const { earliest, latest } = requestableStarts(ctx.now);
  // a page loaded before start dates (December 18, 2026) sends a month instead
  if (input.startDate === undefined && typeof input.month === "string" && /^\d{4}-\d{2}$/.test(input.month)) {
    const first = `${input.month}-01`;
    input.startDate = first < earliest ? earliest : first;
  }
  const startDate = check.day("startDate");
  if (startDate && startDate < earliest) check.fail("startDate", "tooEarly");
  if (startDate && startDate > latest) check.fail("startDate", "tooLate");
  // for another market, the note is where its name goes
  const note = check.lines("note", { min: market === OTHER_MARKET ? 2 : 0, max: 600 });
  check.done();
  await limit(ctx, `wave-request:${user.id}`, 10, 60);

  // the price it is quoted, as the form showed it: the standard terms in its market
  const quote = termsFor("standard", await getSettings(ctx.sql), market);
  const month = startDate.slice(0, 7);
  const id = newId();
  await ctx.sql.tx(async (sql) => {
    await sql.run(
      `insert into wave_requests (id, group_id, user_id, market, month, start_date, note, status, created_at,
         base_price_cents, included_questions, extra_price_cents)
       values (?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?)`,
      [
        id,
        user.group_id,
        user.id,
        market,
        month,
        startDate,
        note,
        ctx.now.toISOString(),
        quote.basePriceCents,
        quote.includedQuestions,
        quote.extraPriceCents,
      ],
    );
    const group =
      (await one<{ name: string }>(sql, `select name from client_groups where id = ?`, [user.group_id]))?.name ?? "";
    const where = market === OTHER_MARKET ? "another market" : marketName(market);
    const start = longDate(startDate, "en");
    await notify(sql, ctx, "waveRequest.new", { requestId: id, market, month, startDate, group, by: fullName(user), note });
    await mailTeam(sql, ctx, "team.waveRequest", `Wave requested: ${group} would like ${where}, from ${start}`, [
      `${fullName(user)} (${group}, ${user.email}) asked for an omnibus wave in ${where}, starting on ${start}. It is waiting for your approval.`,
      `Price shown: ${money(quote.basePriceCents, "en")} for the first ${quote.includedQuestions} questions, ${money(quote.extraPriceCents, "en")} for each additional question (excl. VAT)`,
      ...(note ? [`Their note:\n${note}`] : []),
      `Review the request: ${ctx.siteUrl}/admin/?tab=requests`,
    ]);
  });
  return { waveRequests: await teamWaveRequests(ctx.sql, user.group_id, ctx.now) };
}

/**
 * The client who asked withdraws a request still waiting for the team:
 * { id }. Only they can, as only the one who adds a question can change it;
 * their colleagues see it but cannot. It stays on the team's list, as
 * withdrawn. Its notification is marked read and a new one says it was
 * withdrawn: the team may have seen it already, in the hourly email.
 */
export async function withdrawWaveRequest(ctx: Ctx, input: Input): Promise<{ waveRequests: WaveRequest[] }> {
  const user = await requireClient(ctx);
  await ctx.sql.tx(async (sql) => {
    const row = await findRow(sql, input.id);
    if (row.group_id !== user.group_id) throw notFound();
    if (row.user_id !== user.id) throw new ApiError(403, "forbidden");
    const changed = await sql.run(
      `update wave_requests set status = 'done', outcome = 'withdrawn', handled_at = ?, handled_by = ?
        where id = ? and status = 'new'`,
      [ctx.now.toISOString(), user.id, row.id],
    );
    // the team answered it first
    if (!changed) throw new ApiError(409, "handled");
    await resolveNotification(sql, ctx, row.id);
    const where = row.market === OTHER_MARKET ? "another market" : marketName(row.market);
    const start = row.start_date ? `from ${longDate(row.start_date, "en")}` : monthYear(`${row.month}-01`, "en");
    await notify(sql, ctx, "waveRequest.withdrawn", {
      requestId: row.id,
      market: row.market,
      month: row.month,
      startDate: row.start_date ?? "",
      group: row.group_name,
      by: fullName(user),
    });
    await mailTeam(sql, ctx, "team.waveRequestWithdrawn", `Wave request withdrawn: ${row.group_name}, ${where}, ${start}`, [
      `${fullName(user)} (${row.group_name}, ${user.email}) withdrew their request for an omnibus wave in ${where}, ${start}. It no longer needs an answer.`,
      `See the requests: ${ctx.siteUrl}/admin/?tab=requests`,
    ]);
  });
  return { waveRequests: await teamWaveRequests(ctx.sql, user.group_id, ctx.now) };
}

/** "Spain, from 21 January 2027" (or, for a request made before start dates, "Spain, March 2027"). */
export function requestLine(
  request: { market: string; month: string; startDate: string | null },
  locale: string,
  copy: { line: string; lineFrom: string; other: string },
) {
  const market = request.market === OTHER_MARKET ? copy.other : marketNameIn(request.market, locale);
  return request.startDate
    ? fill(copy.lineFrom, { market, date: longDate(request.startDate, locale) })
    : fill(copy.line, { market, month: monthYear(`${request.month}-01`, locale) });
}

/**
 * Tells the client how their request was answered, in their language: the
 * wave that answers it (with a link), and the team's message.
 */
async function emailAnswer(sql: Sql, ctx: Ctx, row: Row, wave: OpenWave | null, note: string) {
  if (row.user_status !== "active") return;
  const locale = isLocale(row.locale) ? row.locale : "en";
  const t = getDictionary(locale);
  const portal = siteLink(ctx, locale, "portal/");
  await mailClient(sql, ctx, { email: row.email, first_name: row.first_name, locale }, "waveRequestDone", {
    request: requestLine(toRequest(row), locale, t.portal.request),
    status: wave
      ? fill(t.emails.waveRequestDone.open, {
          country: marketNameIn(wave.market, locale),
          month: monthYear(wave.fieldwork_start, locale),
        })
      : "",
    note,
    link: wave ? `${portal}?view=wave&id=${wave.id}` : `${portal}?view=waves`,
  });
}

/**
 * A request answered is no longer news: its notification on the dashboard
 * is marked as read (and so is left out of the team's hourly email).
 */
const resolveNotification = (sql: Sql, ctx: Ctx, requestId: string) =>
  sql.run(
    `update notifications set read_at = ?
      where kind = 'waveRequest.new' and read_at is null and detail like ?`,
    [ctx.now.toISOString(), `%"requestId":"${requestId}"%`],
  );

const findRow = async (sql: Sql, id: unknown) => {
  const row = await one<Row>(sql, `${SELECT} where r.id = ?`, [typeof id === "string" ? id : ""]);
  if (!row) throw notFound();
  return row;
};

/** A request still waiting for the team, for approving it with a new wave (admin.ts). */
export async function waitingRequest(sql: Sql, id: unknown) {
  const row = await findRow(sql, id);
  if (row.status !== "new") throw new ApiError(409, "handled");
  return { id: row.id, market: row.market };
}

/**
 * Approves a waiting request with `wave` (just created for it, or already
 * open), inside the caller's transaction, and emails the client if asked.
 */
export async function approveWith(
  sql: Sql,
  ctx: Ctx,
  adminId: string,
  requestId: string,
  wave: OpenWave,
  { email, note }: { email: boolean; note: string },
) {
  const row = await findRow(sql, requestId);
  const changed = await sql.run(
    `update wave_requests set status = 'done', outcome = 'approved', wave_id = ?, answer = ?, handled_at = ?, handled_by = ?
      where id = ? and status = 'new'`,
    [wave.id, note, ctx.now.toISOString(), adminId, row.id],
  );
  // (a second click, or a colleague first: the client is not emailed twice)
  if (!changed) throw new ApiError(409, "handled");
  await resolveNotification(sql, ctx, row.id);
  if (email) await emailAnswer(sql, ctx, row, wave, note);
}

/**
 * An admin answers a request: { id, outcome: "approved" | "declined", email,
 * note }. Approved means by the wave open for booking in its market (one
 * created for it goes through admin.ts approveWaveRequest instead). With
 * email: true the client is told, in their language; when no wave answers
 * the request, the admin's message is the answer, so it is required.
 * { id, done: false } puts a request back on the waiting list.
 */
export async function markWaveRequest(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const done = input.done !== false;
  const email = done && input.email === true;
  const check = new Check(input);
  const note = check.lines("note", { max: 1000 });

  await ctx.sql.tx(async (sql) => {
    const row = await findRow(sql, input.id);
    if (!done) {
      // (a request its client withdrew stays withdrawn: they no longer want it)
      await sql.run(
        `update wave_requests set status = 'new', outcome = '', wave_id = null, answer = '', handled_at = null, handled_by = null
          where id = ? and status = 'done' and outcome <> 'withdrawn'`,
        [row.id],
      );
      return;
    }
    const open = waveFor(await openWaves(sql, ctx.now), row);
    // (a page loaded before outcomes sends none: the open wave, if any, answers it)
    const outcome = input.outcome === "approved" || input.outcome === "declined" ? input.outcome : open ? "approved" : "declined";
    if (outcome === "approved" && !open) throw new ApiError(409, "noOpenWave");
    if (email && outcome === "declined" && !note) check.fail("note", "required");
    check.done();

    if (outcome === "approved" && open) {
      await approveWith(sql, ctx, admin.id, row.id, open, { email, note }).catch((error: unknown) => {
        // already handled: nothing to do, as before
        if (!(error instanceof ApiError && error.code === "handled")) throw error;
      });
      return;
    }
    const changed = await sql.run(
      `update wave_requests set status = 'done', outcome = 'declined', wave_id = null, answer = ?, handled_at = ?, handled_by = ?
        where id = ? and status = 'new'`,
      [note, ctx.now.toISOString(), admin.id, row.id],
    );
    if (changed) await resolveNotification(sql, ctx, row.id);
    if (email && changed) await emailAnswer(sql, ctx, row, null, note);
  });
  return { ok: true };
}

export async function deleteWaveRequest(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const row = await findRow(ctx.sql, input.id);
  if (!(await ctx.sql.run(`delete from wave_requests where id = ?`, [row.id]))) throw new ApiError(404, "notFound");
  // its notifications go with it, as an access request's does
  await ctx.sql.run(`delete from notifications where kind like 'waveRequest.%' and detail like ?`, [
    `%"requestId":"${row.id}"%`,
  ]);
  return { ok: true };
}
