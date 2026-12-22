import { ApiError, Check, notFound, requireAdmin, type Ctx, type Input } from "./context";
import { one, type Sql } from "./sql";
import type { DataCounts } from "./types";

// Deleting, for the admin: what testing leaves behind (accounts, groups,
// bookings, requests, meetings, notifications) and, once, everything.
//
// Deletes go children first, and every reference to a deleted row is
// either deleted with it or set to null, so the database stays consistent
// whether or not it enforces its foreign keys. Nothing here sends an email.

/** The text an admin types to clear all data. */
export const CLEAR_ALL_WORD = "DELETE";

const idOf = (input: Input) => (typeof input.id === "string" ? input.id : "");

const count = async (sql: Sql, query: string, args: string[] = []) =>
  (await one<{ count: number }>(sql, query, args))?.count ?? 0;

/** Runs a statement for a list of ids, a hundred at a time: `query` holds `(?)` where the ids go. */
async function forIds(sql: Sql, query: string, ids: string[]) {
  let changed = 0;
  for (let start = 0; start < ids.length; start += 100) {
    const chunk = ids.slice(start, start + 100);
    changed += await sql.run(query.replace("(?)", `(${chunk.map(() => "?").join(", ")})`), chunk);
  }
  return changed;
}

/** Bookings, with their questions and activity. */
async function dropBookings(sql: Sql, ids: string[]) {
  if (!ids.length) return 0;
  await forIds(sql, `delete from questions where booking_id in (?)`, ids);
  await forIds(sql, `delete from activity where booking_id in (?)`, ids);
  return forIds(sql, `delete from bookings where id in (?)`, ids);
}

/**
 * Accounts, with their sessions and links. Where they appear as the one who
 * decided a request, handled a meeting, cancelled a booking or edited a
 * question, that mention is cleared.
 */
async function dropUsers(sql: Sql, ids: string[]) {
  if (!ids.length) return 0;
  await forIds(sql, `delete from sessions where user_id in (?)`, ids);
  await forIds(sql, `delete from tokens where user_id in (?)`, ids);
  await forIds(sql, `update access_requests set user_id = null where user_id in (?)`, ids);
  await forIds(sql, `update access_requests set decided_by = null where decided_by in (?)`, ids);
  await forIds(sql, `update meeting_requests set handled_by = null where handled_by in (?)`, ids);
  await forIds(sql, `update bookings set cancelled_by = null where cancelled_by in (?)`, ids);
  await forIds(sql, `update questions set updated_by = null where updated_by in (?)`, ids);
  await forIds(sql, `delete from wave_requests where user_id in (?)`, ids);
  await forIds(sql, `update wave_requests set handled_by = null where handled_by in (?)`, ids);
  return forIds(sql, `delete from users where id in (?)`, ids);
}

/** Bookings, questions and activity these accounts made, outside the given bookings. */
async function authored(sql: Sql, ids: string[], except: string[] = []) {
  if (!ids.length) return 0;
  const people = ids.map(() => "?").join(", ");
  const kept = except.length ? `and booking_id not in (${except.map(() => "?").join(", ")})` : "";
  const keptBookings = except.length ? `and id not in (${except.map(() => "?").join(", ")})` : "";
  return (
    (await count(sql, `select count(*) as count from bookings where created_by in (${people}) ${keptBookings}`, [...ids, ...except])) +
    (await count(sql, `select count(*) as count from questions where created_by in (${people}) ${kept}`, [...ids, ...except])) +
    (await count(sql, `select count(*) as count from activity where actor_id in (${people}) ${kept}`, [...ids, ...except]))
  );
}

/** A booking, active or cancelled, with its questions. No one is emailed. */
export async function deleteBooking(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  await ctx.sql.tx(async (sql) => {
    if (!(await dropBookings(sql, [idOf(input)]))) throw notFound();
  });
  return { ok: true };
}

/**
 * An account. Not one's own, and not one that made bookings or wrote
 * questions: delete those first, or the whole group with everything in it.
 */
export async function deleteUser(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const id = idOf(input);
  if (id === admin.id) throw new ApiError(409, "ownAccount");
  await ctx.sql.tx(async (sql) => {
    if (!(await one(sql, `select id from users where id = ?`, [id]))) throw notFound();
    if (await authored(sql, [id])) throw new ApiError(409, "userInUse");
    await dropUsers(sql, [id]);
  });
  return { ok: true };
}

/**
 * A client group. An empty one simply goes; with `everything: true` its
 * bookings (with their questions), its people and the requests they came
 * from go with it.
 */
export async function deleteGroup(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const id = idOf(input);
  const everything = input.everything === true;
  return ctx.sql.tx(async (sql) => {
    if (!(await one(sql, `select id from client_groups where id = ?`, [id]))) throw notFound();
    const bookings = (await sql.all<{ id: string }>(`select id from bookings where group_id = ?`, [id])).map((row) => row.id);
    const people = (await sql.all<{ id: string }>(`select id from users where group_id = ?`, [id])).map((row) => row.id);
    if (bookings.length + people.length && !everything) throw new ApiError(409, "groupInUse");
    // someone who moved here from another group may have booked there
    if (await authored(sql, people, bookings)) throw new ApiError(409, "userInUse");
    await dropBookings(sql, bookings);
    await forIds(sql, `delete from access_requests where user_id in (?)`, people);
    await sql.run(`delete from wave_requests where group_id = ?`, [id]);
    await dropUsers(sql, people);
    await sql.run(`delete from client_groups where id = ?`, [id]);
    return { ok: true, bookings: bookings.length, people: people.length };
  });
}

/** An access request, waiting or decided. The account it made, if any, stays. */
export async function deleteRequest(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const id = idOf(input);
  await ctx.sql.tx(async (sql) => {
    if (!(await sql.run(`delete from access_requests where id = ?`, [id]))) throw notFound();
    await sql.run(`delete from notifications where kind = 'request.new' and detail like ?`, [`%"requestId":"${id}"%`]);
  });
  return { ok: true };
}

/** A meeting or meeting request. One booked on Cal.com stays there: cancel it in Cal.com. */
export async function deleteMeeting(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const id = idOf(input);
  await ctx.sql.tx(async (sql) => {
    if (!(await sql.run(`delete from meeting_requests where id = ?`, [id]))) throw notFound();
    await sql.run(`delete from notifications where kind = 'meeting.new' and detail like ?`, [`%"meetingId":"${id}"%`]);
  });
  return { ok: true };
}

/** Every notification on the dashboard. */
export async function clearNotifications(ctx: Ctx) {
  await requireAdmin(ctx);
  return { deleted: await ctx.sql.run(`delete from notifications`) };
}

/** How much there is: what "Clear all data" would delete. */
export async function dataCounts(sql: Sql): Promise<DataCounts> {
  const of = (table: string, where = "1 = 1") => count(sql, `select count(*) as count from ${table} where ${where}`);
  return {
    clients: await of("users", "role = 'client'"),
    groups: await of("client_groups"),
    bookings: await of("bookings"),
    questions: await of("questions"),
    requests: await of("access_requests"),
    waveRequests: await of("wave_requests"),
    meetings: await of("meeting_requests"),
    notifications: await of("notifications"),
    emails: await of("emails"),
    waves: await of("waves"),
  };
}

export async function counts(ctx: Ctx) {
  await requireAdmin(ctx);
  return dataCounts(ctx.sql);
}

/**
 * Everything but the admin accounts and the settings: client accounts and
 * groups, bookings and questions, requests, meetings, notifications and
 * emails, and the waves too when `waves: true`. The admin types DELETE.
 *
 * With `keepAccounts: true` the client accounts stay as well, as they are:
 * in their groups, with their passwords, sessions and unused links. Only
 * what they did goes.
 */
export async function clearAllData(ctx: Ctx, input: Input) {
  await requireAdmin(ctx);
  const check = new Check(input);
  if (input.confirm !== CLEAR_ALL_WORD) check.fail("confirm", "confirm");
  check.done();
  const waves = input.waves === true;
  const keepAccounts = input.keepAccounts === true;
  return ctx.sql.tx(async (sql) => {
    const before = await dataCounts(sql);
    await sql.run(`delete from activity`);
    await sql.run(`delete from questions`);
    await sql.run(`delete from bookings`);
    if (waves) await sql.run(`delete from waves`);
    await sql.run(`delete from access_requests`);
    await sql.run(`delete from wave_requests`);
    await sql.run(`delete from meeting_requests`);
    await sql.run(`delete from notifications`);
    await sql.run(`delete from emails`);
    await sql.run(`delete from rate_limits`);
    if (!keepAccounts) {
      const clients = (await sql.all<{ id: string }>(`select id from users where role = 'client'`)).map((row) => row.id);
      await dropUsers(sql, clients);
      await sql.run(`update users set group_id = null where group_id is not null`);
      await sql.run(`delete from client_groups`);
    }
    return {
      ok: true,
      deleted: {
        ...before,
        waves: waves ? before.waves : 0,
        clients: keepAccounts ? 0 : before.clients,
        groups: keepAccounts ? 0 : before.groups,
      },
    };
  });
}
