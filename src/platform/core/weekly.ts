import { fill, getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { longDate, money, monthYear } from "../format";
import { ApiError, requireAdmin, siteLink, type Ctx, type UserRow } from "./context";
import { monthStart, todayIn } from "./dates";
import { mailClient } from "./mail";
import { marketNameIn } from "./markets";
import { getSettings } from "./settings";
import { one, type Sql } from "./sql";
import type { WeeklyStatus } from "./types";
import type { WaveRow } from "./waves";

// The weekly email to clients (Ray, December 2026): every Monday at 10:00 in
// Brussels, the omnibus waves of this month and next that can still be
// booked, and a reminder that a wave can be requested in a market that has
// none.
//
// On Vercel, two cron jobs (vercel.json) call /api/cron/weekly/summer/ and
// /winter/ on Mondays at 08:00 and at 09:00 UTC: 10:00 in Brussels in summer
// and in winter. On
// Vercel's free plan a call may come at any time within its hour. The call
// that comes while it is between 10:00 and 12:00 in Brussels sends, the other
// does nothing, and each Monday's email goes once however often it is called.

const ZONE = "Europe/Brussels";

/** Whether it is Monday, between 10:00 and 12:00, in Brussels. */
export function weeklyDue(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const weekday = parts.find((part) => part.type === "weekday")?.value;
  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  return weekday === "Mon" && hour >= 10 && hour < 12;
}

/** This month's and next month's waves whose questions can still be sent. */
async function upcomingWaves(sql: Sql, now: Date) {
  const today = todayIn(now);
  return sql.all<WaveRow>(
    `select * from waves
      where status = 'published' and questions_due >= ?
        and fieldwork_start >= ? and fieldwork_start < ?
      order by fieldwork_start, market`,
    [today, monthStart(today), monthStart(today, 2)],
  );
}

const recipientsQuery = `
  from users where role = 'client' and status = 'active' and group_id is not null and weekly_email = 1`;

/**
 * The list of waves, as paragraphs: one per month, its name and then a line
 * per wave ("Spain: Questions by 4 January 2027 · From 470.00 € for 3
 * questions"), which the designed email shows as a small table.
 */
function waveList(waves: WaveRow[], locale: string, booked: (wave: WaveRow) => boolean) {
  const t = getDictionary(isLocale(locale) ? locale : "en");
  const months = new Map<string, string[]>();
  for (const wave of waves) {
    const month = monthYear(wave.fieldwork_start, locale);
    const price =
      wave.base_price_cents === 0
        ? fill(t.price.freeFor, { count: String(wave.max_questions ?? wave.included_questions) })
        : fill(t.price.from, {
            price: money(wave.base_price_cents, locale),
            count: String(wave.included_questions),
          });
    const due = fill(t.wavesLive.deadline, { date: longDate(wave.questions_due, locale) });
    const line = `${marketNameIn(wave.market, locale)}: ${due} · ${booked(wave) ? t.portal.card.booked : price}`;
    months.set(month, [...(months.get(month) ?? []), line]);
  }
  return [...months.entries()].map(([month, lines]) => [month, ...lines].join("\n"));
}

async function sendTo(
  sql: Sql,
  ctx: Ctx,
  person: Pick<UserRow, "email" | "first_name" | "locale">,
  waves: WaveRow[],
  booked: (wave: WaveRow) => boolean,
  { copy = true } = {},
) {
  const today = todayIn(ctx.now);
  const locale = isLocale(person.locale) ? person.locale : "en";
  const portal = siteLink(ctx, locale, "portal/");
  const months = `${monthYear(monthStart(today), locale)} – ${monthYear(monthStart(today, 1), locale)}`;
  await mailClient(
    sql,
    ctx,
    person,
    "weekly",
    {
      months,
      waves: waves.length ? waveList(waves, locale, booked) : [getDictionary(locale).emails.weekly.none],
      link: `${portal}?view=waves`,
      requestLink: `${portal}?view=waves&request=1`,
    },
    [],
    { copy },
  );
}

/**
 * GET /cron/weekly/…: sends the week's email to every client who has not turned
 * it off, if it is due and has not gone yet. Called by the scheduler only.
 */
export async function runWeekly(ctx: Ctx) {
  if (!ctx.cron) throw new ApiError(403, "forbidden");
  const { sql } = ctx;
  if (!weeklyDue(ctx.now)) return { sent: 0, reason: "notNow" };
  if (!(await getSettings(sql)).weeklyEmail) return { sent: 0, reason: "off" };

  // this Monday's email is claimed first, so that it can only go once
  const today = todayIn(ctx.now);
  const claimed = await sql.run(
    `insert into settings (key, value) values ('weeklySentOn', ?)
     on conflict (key) do update set value = excluded.value where settings.value <> excluded.value`,
    [today],
  );
  if (!claimed) return { sent: 0, reason: "alreadySent" };

  const waves = await upcomingWaves(sql, ctx.now);
  const people = waves.length ? await sql.all<UserRow>(`select * ${recipientsQuery} order by email`) : [];
  const bookings = await sql.all<{ wave_id: string; group_id: string }>(
    `select wave_id, group_id from bookings where status = 'active'`,
  );
  const booked = new Set(bookings.map((booking) => `${booking.group_id} ${booking.wave_id}`));
  for (const person of people) {
    await sendTo(sql, ctx, person, waves, (wave) => booked.has(`${person.group_id} ${wave.id}`));
  }
  await sql.run(
    `insert into settings (key, value) values ('weeklyCount', ?)
     on conflict (key) do update set value = excluded.value`,
    [String(people.length)],
  );
  return { sent: people.length, reason: waves.length ? "sent" : "noWaves" };
}

/** GET /admin/weekly: where the weekly email stands. */
export async function weeklyStatus(ctx: Ctx): Promise<WeeklyStatus> {
  await requireAdmin(ctx);
  const { sql } = ctx;
  const stored = async (key: string) =>
    (await one<{ value: string }>(sql, `select value from settings where key = ?`, [key]))?.value ?? null;
  return {
    enabled: (await getSettings(sql)).weeklyEmail,
    lastSentOn: await stored("weeklySentOn"),
    lastCount: Number(await stored("weeklyCount")) || 0,
    recipients: (await one<{ count: number }>(sql, `select count(*) as count ${recipientsQuery}`))?.count ?? 0,
    waves: (await upcomingWaves(sql, ctx.now)).length,
  };
}

/** POST /admin/weekly/preview: this week's email, to the admin asking (no copy to the team's inbox). */
export async function previewWeekly(ctx: Ctx) {
  const admin = await requireAdmin(ctx);
  await sendTo(ctx.sql, ctx, admin, await upcomingWaves(ctx.sql, ctx.now), () => false, { copy: false });
  return { to: admin.email };
}
