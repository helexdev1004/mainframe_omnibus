import { fill, getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { monthYear } from "../format";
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
import { monthStart, todayIn } from "./dates";
import { mailClient, mailTeam } from "./mail";
import { isMarket, marketName, marketNameIn } from "./markets";
import { one, type Sql } from "./sql";
import type { AdminWaveRequest, WaveRequest } from "./types";
import { notify } from "./waves";

// "Request a wave" (Ray, December 2026): a client whose market has no wave
// scheduled asks for one. The team is told (dashboard and email) and marks
// the request as done once it has answered, e.g. by scheduling the wave. The
// client can be emailed the answer: the team's message, and a link to the
// wave when one in that market is open for booking.

/** How far ahead a wave can be requested, in months after this one. */
export const MONTHS_AHEAD = 12;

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
         h.first_name as handler_first, h.last_name as handler_last
    from wave_requests r
    join users u on u.id = r.user_id
    join client_groups g on g.id = r.group_id
    left join users h on h.id = r.handled_by`;

const toRequest = (row: Row): WaveRequest => ({
  id: row.id,
  market: row.market,
  month: row.month,
  note: row.note,
  status: row.status,
  by: { id: row.user_id, name: fullName(row) },
  createdAt: row.created_at,
});

/** The months a wave can be requested for: this one and the next twelve ("2027-03"). */
export function requestableMonths(now: Date) {
  const today = todayIn(now);
  return Array.from({ length: MONTHS_AHEAD + 1 }, (_, index) => monthStart(today, index).slice(0, 7));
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

type OpenWave = { id: string; market: string; fieldwork_start: string };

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
      wave: wave && { id: wave.id, fieldworkStart: wave.fieldwork_start },
    };
  });
}

/** A client asks for a wave: { market, month, note }. */
export async function requestWave(ctx: Ctx, input: Input): Promise<{ waveRequests: WaveRequest[] }> {
  const user = await requireClient(ctx);
  const check = new Check(input);
  const market = isMarket(input.market) || input.market === OTHER_MARKET ? (input.market as string) : "";
  if (!market) check.fail("market", input.market ? "option" : "required");
  const month = check.oneOf("month", requestableMonths(ctx.now));
  // for another market, the note is where its name goes
  const note = check.lines("note", { min: market === OTHER_MARKET ? 2 : 0, max: 600 });
  check.done();
  await limit(ctx, `wave-request:${user.id}`, 10, 60);

  await ctx.sql.tx(async (sql) => {
    await sql.run(
      `insert into wave_requests (id, group_id, user_id, market, month, note, status, created_at)
       values (?, ?, ?, ?, ?, ?, 'new', ?)`,
      [newId(), user.group_id, user.id, market, month, note, ctx.now.toISOString()],
    );
    const group =
      (await one<{ name: string }>(sql, `select name from client_groups where id = ?`, [user.group_id]))?.name ?? "";
    const where = market === OTHER_MARKET ? "another market" : marketName(market);
    const when = monthYear(`${month}-01`, "en");
    await notify(sql, ctx, "waveRequest.new", { market, month, group, by: fullName(user), note });
    await mailTeam(sql, ctx, "team.waveRequest", `Wave requested: ${group} would like ${where}, ${when}`, [
      `${fullName(user)} (${group}, ${user.email}) asked for an omnibus wave in ${where} in ${when}.`,
      ...(note ? [`Their note:\n${note}`] : []),
      `Review the request: ${ctx.siteUrl}/admin/?tab=requests`,
    ]);
  });
  return { waveRequests: await teamWaveRequests(ctx.sql, user.group_id, ctx.now) };
}

const findRequest = async (sql: Sql, id: unknown) => {
  const row = await one<{ id: string }>(sql, `select id from wave_requests where id = ?`, [
    typeof id === "string" ? id : "",
  ]);
  if (!row) throw notFound();
  return row;
};

/**
 * An admin marks a request as done (or, with done: false, as open again).
 * With email: true the client is told, in their language: the admin's note,
 * and a link to the wave if one in that market is open for booking. Without
 * such a wave the note is the answer, so it is required.
 */
export async function markWaveRequest(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const done = input.done !== false;
  const email = done && input.email === true;
  const check = new Check(input);
  const note = check.lines("note", { max: 1000 });

  await ctx.sql.tx(async (sql) => {
    const row = await one<Row>(sql, `${SELECT} where r.id = ?`, [typeof input.id === "string" ? input.id : ""]);
    if (!row) throw notFound();
    const wave = email ? waveFor(await openWaves(sql, ctx.now), row) : null;
    if (email && !wave && !note) check.fail("note", "required");
    check.done();

    // (only a change counts: a second click does not email the client twice)
    const changed = await sql.run(
      `update wave_requests set status = ?, handled_at = ?, handled_by = ? where id = ? and status = ?`,
      done ? ["done", ctx.now.toISOString(), admin.id, row.id, "new"] : ["new", null, null, row.id, "done"],
    );
    if (!email || !changed || row.user_status !== "active") return;

    const locale = isLocale(row.locale) ? row.locale : "en";
    const t = getDictionary(locale);
    const market = row.market === OTHER_MARKET ? t.portal.request.other : marketNameIn(row.market, locale);
    const portal = siteLink(ctx, locale, "portal/");
    await mailClient(sql, ctx, { email: row.email, first_name: row.first_name, locale }, "waveRequestDone", {
      request: fill(t.portal.request.line, { market, month: monthYear(`${row.month}-01`, locale) }),
      status: wave
        ? fill(t.emails.waveRequestDone.open, {
            country: marketNameIn(wave.market, locale),
            month: monthYear(wave.fieldwork_start, locale),
          })
        : "",
      note,
      link: wave ? `${portal}?view=wave&id=${wave.id}` : `${portal}?view=waves`,
    });
  });
  return { ok: true };
}

export async function deleteWaveRequest(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const row = await findRequest(ctx.sql, input.id);
  if (!(await ctx.sql.run(`delete from wave_requests where id = ?`, [row.id]))) throw new ApiError(404, "notFound");
  return { ok: true };
}
