import { longDate, meetingTime, monthYear } from "../format";
import { ApiError, requireAdmin, type Ctx } from "./context";
import { mailTeamNow, teamRecipients } from "./mail";
import { marketName } from "./markets";
import { getSettings } from "./settings";
import { one, type Sql } from "./sql";
import type { NotificationKind, TeamDigestStatus, TeamEmails } from "./types";

// The team's notification email (Ray, December 2026). Everything that comes
// in (access requests, bookings, questions added, changed or removed, wave
// requests, meetings…) is a notification on the admin dashboard. Rather
// than an email for each, which would be a lot when clients work on their
// questions, the team gets one email an hour at most, on the hour from 9:00
// to 18:00 Brussels time, listing every notification it has not read yet.
// It goes only when something new has come in since the last one.
//
// On Vercel, a schedule (vercel.json, "schedules") calls
// /api/cron/notifications/ at 9:00, 10:00 … 18:00 in Brussels. On Vercel's
// free plan a call can come up to 15 minutes late. Each hour's email is
// claimed once, so it goes once however often the address is called.

const ZONE = "Europe/Brussels";
export const FIRST_HOUR = 9;
export const LAST_HOUR = 18;
/** the most notifications listed in one email; the dashboard has the rest */
const MOST_LISTED = 40;

type Row = { id: string; at: string; kind: NotificationKind; detail: string };

function brussels(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return {
    day: `${part("year")}-${part("month")}-${part("day")}`,
    hour: Number(part("hour")),
    weekend: part("weekday") === "Sat" || part("weekday") === "Sun",
  };
}

/**
 * The hour an email would be for ("2026-12-18T14"), or null when none goes:
 * outside 9:00–18:59 in Brussels, at the weekend (unless every day is
 * chosen), or when the team is not emailed hourly.
 */
export function digestSlot(now: Date, mode: TeamEmails) {
  if (mode !== "weekdays" && mode !== "everyDay") return null;
  const { day, hour, weekend } = brussels(now);
  if (hour < FIRST_HOUR || hour > LAST_HOUR) return null;
  if (weekend && mode === "weekdays") return null;
  return `${day}T${String(hour).padStart(2, "0")}`;
}

/** A time as the team reads it: "14:05" today, "Thu 17 Dec, 16:40" before. */
function when(iso: string, now: Date) {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
  if (brussels(new Date(iso)).day === brussels(now).day) return time;
  const day = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(iso));
  return `${day}, ${time}`;
}

/**
 * A notification as one line of the email, "Label: what happened", which
 * the designed email shows as a row of a small table.
 */
export function notificationLine(kind: NotificationKind, detail: Record<string, string>) {
  const wave = detail.market && detail.start ? `${marketName(detail.market)}, ${monthYear(detail.start, "en")}` : "";
  const who = detail.group ? `${detail.by} (${detail.group})` : detail.by;
  switch (kind) {
    case "request.new":
      return `Access request: ${detail.name}, ${detail.company}`;
    case "meeting.new":
      return detail.startsAt
        ? `Meeting: ${detail.name} (${detail.company}) booked a meeting for ${meetingTime(detail.startsAt, "en")}`
        : `Meeting: ${detail.name} (${detail.company}) would like a meeting`;
    case "booking.new":
      return `New booking: ${detail.group} booked ${wave} (${detail.by}, ${detail.questions} ${
        detail.questions === "1" ? "question" : "questions"
      })`;
    case "questions.added":
      return `Question added: ${who} added a question to ${wave}, now ${detail.questions}`;
    case "questions.updated":
      return `Question changed: ${who} changed question ${detail.position} of ${wave}`;
    case "questions.removed":
      return `Question removed: ${who} removed question ${detail.position} of ${wave}, now ${detail.questions}`;
    case "booking.cancelled":
      return `Booking cancelled: ${who} cancelled the booking of ${wave}`;
    case "user.activated":
      return `Account activated: ${detail.name}`;
    case "waveRequest.new":
      return `Wave request: ${who} would like a wave in ${requested(detail)}`;
    case "waveRequest.withdrawn":
      return `Wave request withdrawn: ${who} no longer needs the wave in ${requested(detail)}`;
  }
}

/** "Canada, from 1 February 2027": a wave request's market and start. */
function requested(detail: Record<string, string>) {
  const market = detail.market === "other" ? "another market" : marketName(detail.market);
  const start = detail.startDate ? `from ${longDate(detail.startDate, "en")}` : monthYear(`${detail.month}-01`, "en");
  return `${market}, ${start}`;
}

const line = (row: Row, now: Date) =>
  `${notificationLine(row.kind, JSON.parse(row.detail) as Record<string, string>)} · ${when(row.at, now)}`;

/** The unread notifications, newest first. */
const unreadRows = (sql: Sql) =>
  sql.all<Row>(`select id, at, kind, detail from notifications where read_at is null order by at desc, rowid desc`);

const stored = async (sql: Sql, key: string) =>
  (await one<{ value: string }>(sql, `select value from settings where key = ?`, [key]))?.value ?? null;

const store = (sql: Sql, key: string, value: string) =>
  sql.run(
    `insert into settings (key, value) values (?, ?)
     on conflict (key) do update set value = excluded.value`,
    [key, value],
  );

/**
 * Notifications newer than this have not been in an email yet: the time of
 * the last hourly check. Before the first, every unread one is new.
 */
async function lastEmailed(sql: Sql) {
  return (await stored(sql, "teamDigestUpTo")) ?? "";
}

/**
 * The email: the new notifications, then the older ones still unread, as
 * small tables; a button to the dashboard; and when it comes.
 */
async function sendDigest(sql: Sql, ctx: Ctx, unread: Row[], fresh: number, recipients: string[], mode: TeamEmails) {
  const newer = unread.slice(0, fresh);
  const older = unread.slice(fresh);
  const shownNew = newer.slice(0, MOST_LISTED);
  const shownOld = older.slice(0, Math.max(0, MOST_LISTED - shownNew.length));
  const hidden = unread.length - shownNew.length - shownOld.length;
  const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
  const subject = `Omnibus: ${plural(fresh, "new notification", "new notifications")}`;
  const days = mode === "everyDay" ? "every day" : "Monday to Friday";

  await mailTeamNow(
    sql,
    ctx,
    "team.digest",
    subject,
    [
      older.length
        ? `${plural(fresh, "new notification has", "new notifications have")} come in since the last email. With the older ones still unread, ${plural(unread.length, "notification is", "notifications are")} waiting on the dashboard.`
        : `${plural(fresh, "new notification has", "new notifications have")} come in since the last email.`,
      ["New", ...shownNew.map((row) => line(row, ctx.now))].join("\n"),
      ...(shownOld.length ? [["Still unread", ...shownOld.map((row) => line(row, ctx.now))].join("\n")] : []),
      ...(hidden > 0 ? [`And ${hidden} more on the dashboard.`] : []),
      `Open the dashboard: ${ctx.siteUrl}/admin/`,
      `This email comes at most once an hour, from ${FIRST_HOUR}:00 to ${LAST_HOUR}:00 Brussels time, ${days}, and only when something new has come in. Notifications marked as read on the dashboard are not listed. Who gets it, and when, is set in Settings → Emails.`,
    ],
    recipients,
  );
}

/**
 * GET /cron/notifications: the hour's email to the team, if it is time, it
 * has not gone this hour, and something new has come in. Called by the
 * scheduler only.
 */
export async function runTeamDigest(ctx: Ctx) {
  if (!ctx.cron) throw new ApiError(403, "forbidden");
  const { sql } = ctx;
  const { teamEmails: mode } = await getSettings(sql);
  const slot = digestSlot(ctx.now, mode);
  if (!slot) return { sent: 0, reason: mode === "weekdays" || mode === "everyDay" ? "notNow" : "off" };

  // this hour is claimed first, so that its email can only go once
  const claimed = await sql.run(
    `insert into settings (key, value) values ('teamDigestSlot', ?)
     on conflict (key) do update set value = excluded.value where settings.value <> excluded.value`,
    [slot],
  );
  if (!claimed) return { sent: 0, reason: "alreadySent" };

  const since = await lastEmailed(sql);
  const unread = await unreadRows(sql);
  const fresh = unread.filter((row) => row.at > since).length;
  await store(sql, "teamDigestUpTo", ctx.now.toISOString());
  if (!fresh) return { sent: 0, reason: "nothingNew" };

  const recipients = await teamRecipients(sql);
  await sendDigest(sql, ctx, unread, fresh, recipients, mode);
  await store(sql, "teamDigestSentAt", ctx.now.toISOString());
  await store(sql, "teamDigestCount", String(fresh));
  return { sent: recipients.length, reason: "sent" };
}

/** GET /admin/team-digest: where the team's notification email stands. */
export async function teamDigestStatus(ctx: Ctx): Promise<TeamDigestStatus> {
  await requireAdmin(ctx);
  const { sql } = ctx;
  const since = await lastEmailed(sql);
  const unread = await unreadRows(sql);
  return {
    mode: (await getSettings(sql)).teamEmails,
    lastSentAt: await stored(sql, "teamDigestSentAt"),
    lastCount: Number(await stored(sql, "teamDigestCount")) || 0,
    unread: unread.length,
    fresh: unread.filter((row) => row.at > since).length,
    recipients: await teamRecipients(sql),
  };
}

/**
 * POST /admin/team-digest/preview: the email as it would go now, to the
 * admin asking. The unread notifications since the last email count as new
 * (all of them if none are). Nothing is marked as sent.
 */
export async function previewTeamDigest(ctx: Ctx) {
  const admin = await requireAdmin(ctx);
  const { sql } = ctx;
  const unread = await unreadRows(sql);
  if (!unread.length) return { to: admin.email, count: 0 };
  const since = await lastEmailed(sql);
  const fresh = unread.filter((row) => row.at > since).length || unread.length;
  const { teamEmails } = await getSettings(sql);
  await sendDigest(sql, ctx, unread, fresh, [admin.email], teamEmails === "everyDay" ? "everyDay" : "weekdays");
  return { to: admin.email, count: unread.length };
}
