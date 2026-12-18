import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { isName } from "@/lib/validation";
import { meetingTime } from "../format";
import {
  ApiError,
  Check,
  fullName,
  limit,
  notFound,
  requireAdmin,
  siteLink,
  type Ctx,
  type Input,
} from "./context";
import { newId } from "./crypto";
import { mailClient, mailTeam } from "./mail";
import { MEETING_TIME_ZONE, meetingSlots, type Taken } from "./meetingSlots";
import { getSettings } from "./settings";
import { one, type Sql } from "./sql";
import type { AdminMeeting, MeetingSlots, MeetingStatus } from "./types";
import { notify } from "./waves";

// "Book a meeting". A visitor picks a free time in the calendar and the
// meeting is booked; both sides are emailed. When nothing can be booked
// online, the visitor writes when suits them instead, and the team agrees a
// time by email and marks the request as arranged.

/** Digits, spaces and + ( ) - . : what phone numbers are written with. */
const PHONE = /^\+?[\d\s().-]{6,30}$/;

export const isPhone = (value: string) => PHONE.test(value.trim()) && /\d{6}/.test(value.replace(/\D/g, ""));

const FORMATS = { video: "Video call", phone: "Phone call" } as const;

/** The meetings that take up time in the calendar. */
const takenTimes = (sql: Sql) =>
  sql.all<Taken>(
    `select starts_at as startsAt, minutes from meeting_requests
      where status = 'booked' and starts_at is not null`,
  );

/** The free times visitors can choose from. */
export async function slots(ctx: Ctx): Promise<MeetingSlots> {
  const settings = await getSettings(ctx.sql);
  const link = settings.meetingLink.trim() || null;
  return {
    timeZone: MEETING_TIME_ZONE,
    minutes: settings.meetingMinutes,
    // with an outside booking page, this calendar is not offered
    days: link ? [] : meetingSlots(settings, ctx.now, await takenTimes(ctx.sql)),
    link,
  };
}

export async function requestMeeting(ctx: Ctx, input: Input) {
  await limit(ctx, `meeting:${ctx.ip}`, ctx.demo ? 500 : 10, 60);

  const check = new Check(input);
  const firstName = check.text("firstName", { max: 60 });
  const lastName = check.text("lastName", { max: 60 });
  if (firstName && !isName(firstName)) check.fail("firstName", "name");
  if (lastName && !isName(lastName)) check.fail("lastName", "name");
  const company = check.text("company", { min: 2, max: 120 });
  const email = check.email("email");
  const format = check.oneOf("format", ["video", "phone"] as const);
  const phone = check.text("phone", { min: 0, max: 30 });
  // a phone call needs a number to call
  if (phone && !isPhone(phone)) check.fail("phone", "phone");
  else if (!phone && format === "phone") check.fail("phone", "required");
  const startsAt = typeof input.startsAt === "string" && input.startsAt ? input.startsAt : null;
  const times = check.text("times", { min: 0, max: 300 });
  // a time from the calendar, or else words saying when suits them
  if (!startsAt && !times) check.fail("startsAt", "required");
  const topic = check.lines("topic", { max: 2000 });
  const locale = (isLocale(String(input.locale)) ? String(input.locale) : "en") as Locale;
  check.done();

  const id = newId();
  await ctx.sql.tx(async (sql) => {
    const settings = await getSettings(sql);
    if (startsAt) {
      // the time must still be free: someone may have taken it meanwhile
      const free = meetingSlots(settings, ctx.now, await takenTimes(sql)).some((day) =>
        day.times.some((slot) => slot.startsAt === startsAt),
      );
      if (!free) throw new ApiError(409, "slotTaken");
    }
    await sql.run(
      `insert into meeting_requests (id, first_name, last_name, company, email, phone, format, starts_at,
         minutes, times, topic, locale, status, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        firstName,
        lastName,
        company,
        email,
        phone,
        format,
        startsAt,
        settings.meetingMinutes,
        startsAt ? "" : times,
        topic,
        locale,
        startsAt ? "booked" : "pending",
        ctx.now.toISOString(),
      ],
    );

    const name = `${firstName} ${lastName}`;
    const when = startsAt ? meetingTime(startsAt, "en") : "";
    await notify(sql, ctx, "meeting.new", { meetingId: id, name, company, startsAt: startsAt ?? "" });
    await mailTeam(
      sql,
      ctx,
      "team.meeting",
      startsAt ? `Meeting booked: ${name}, ${company}, ${when}` : `Meeting request: ${name}, ${company}`,
      [
        startsAt
          ? `${name} (${company}) booked a meeting with the Main Frame team: ${when}.`
          : `${name} (${company}) would like to meet the Main Frame team. No time could be booked online.`,
        [
          `Email: ${email}`,
          phone && `Phone: ${phone}`,
          `Format: ${FORMATS[format]}`,
          !startsAt && times && `When suits them: ${times}`,
        ]
          .filter(Boolean)
          .join("\n"),
        ...(topic ? [`What they would like to discuss:\n${topic}`] : []),
        startsAt
          ? format === "video"
            ? `Please email ${email} the link to join the call. All meetings: ${ctx.siteUrl}/admin/?tab=meetings`
            : `All meetings: ${ctx.siteUrl}/admin/?tab=meetings`
          : `Reply to ${email} to agree a time, then mark the request as arranged: ${ctx.siteUrl}/admin/?tab=meetings`,
      ],
    );

    const visitor = { email, first_name: firstName, locale };
    if (startsAt) {
      const copy = getDictionary(locale).meeting;
      await mailClient(sql, ctx, visitor, "meetingBooked", {
        when: meetingTime(startsAt, locale),
        how: format === "video" ? copy.howVideo : copy.howPhone.replace("{phone}", () => phone),
      });
    } else {
      await mailClient(sql, ctx, visitor, "meetingReceived");
    }
  });

  return { ok: true, id, status: startsAt ? "booked" : "pending" };
}

type MeetingRow = {
  id: string;
  first_name: string;
  last_name: string;
  company: string;
  email: string;
  phone: string;
  format: "video" | "phone";
  starts_at: string | null;
  minutes: number;
  times: string;
  topic: string;
  locale: string;
  status: MeetingStatus;
  created_at: string;
  handled_at: string | null;
  handler_first: string | null;
  handler_last: string | null;
  cal_uid: string | null;
};

export async function meetings(
  ctx: Ctx,
): Promise<{ meetings: AdminMeeting[]; settings: MeetingSlots; calReceived: number }> {
  await requireAdmin(ctx);
  const rows = await ctx.sql.all<MeetingRow>(
    `select m.*, u.first_name as handler_first, u.last_name as handler_last
       from meeting_requests m left join users u on u.id = m.handled_by
      order by coalesce(m.starts_at, m.created_at) desc limit 500`,
  );
  return {
    meetings: rows.map((row) => ({
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      company: row.company,
      email: row.email,
      phone: row.phone,
      format: row.format,
      startsAt: row.starts_at,
      minutes: row.minutes,
      times: row.times,
      topic: row.topic,
      locale: row.locale,
      status: row.status,
      createdAt: row.created_at,
      handledAt: row.handled_at,
      handledBy: row.handler_first
        ? fullName({ first_name: row.handler_first, last_name: row.handler_last ?? "" })
        : null,
      source: row.cal_uid ? "cal" : "site",
    })),
    // so the calendar can show the free times next to the booked ones
    settings: await slots(ctx),
    // whether Cal.com has ever reached the platform (its webhook is set up)
    calReceived:
      (await one<{ count: number }>(ctx.sql, `select count(*) as count from meeting_requests where cal_uid is not null`))
        ?.count ?? 0,
  };
}

/* ------------------------------------------------------------------ */
/* Meetings booked on Cal.com                                          */
/*                                                                     */
/* Cal.com tells the platform about each booking on Ray's page (a      */
/* webhook to /api/webhooks/cal, checked in the server's route), so    */
/* the admin's Meetings tab and dashboard show the same meetings as    */
/* Cal.com. Cal.com itself emails both sides and sends the Teams       */
/* link: nothing is emailed from here.                                 */
/* ------------------------------------------------------------------ */

type CalPayload = {
  uid?: unknown;
  startTime?: unknown;
  endTime?: unknown;
  length?: unknown;
  attendees?: { name?: unknown; email?: unknown; language?: { locale?: unknown } }[];
  responses?: Record<string, { value?: unknown } | undefined>;
  additionalNotes?: unknown;
  description?: unknown;
  // how Cal.com names the booking a reschedule replaces, depending on its version
  rescheduleUid?: unknown;
  fromReschedule?: unknown;
  rescheduledFromUid?: unknown;
};

const text = (value: unknown, max = 2000) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** A booking's details as the meetings table holds them. */
function readCalBooking(payload: CalPayload) {
  const uid = text(payload.uid, 200);
  const start = new Date(text(payload.startTime, 40));
  const end = new Date(text(payload.endTime, 40));
  if (!uid || Number.isNaN(start.getTime())) throw new ApiError(400, "invalid");
  const attendee = payload.attendees?.[0];
  const answers = payload.responses ?? {};
  const name = text(attendee?.name, 120) || text(answers.name?.value, 120);
  const [firstName = "", ...rest] = name.split(/\s+/);
  const minutes = Number.isNaN(end.getTime())
    ? Number(payload.length) || 30
    : Math.max(5, Math.round((end.getTime() - start.getTime()) / 60_000));
  const locale = text(attendee?.language?.locale, 10).slice(0, 2);
  return {
    uid,
    startsAt: start.toISOString(),
    minutes,
    firstName: firstName || "Guest",
    lastName: rest.join(" "),
    email: (text(attendee?.email, 254) || text(answers.email?.value, 254)).toLowerCase(),
    company: text(answers.company?.value, 120),
    phone: text(answers.phone?.value ?? answers.attendeePhoneNumber?.value, 30),
    topic: text(answers.notes?.value) || text(payload.additionalNotes) || text(payload.description),
    locale: isLocale(locale) ? locale : "en",
  };
}

/** What Cal.com sent: a booking made, moved or cancelled. Anything else is ignored. */
export async function fromCal(ctx: Ctx, body: unknown): Promise<{ ok: true; action: string }> {
  const event = (typeof body === "object" && body !== null ? body : {}) as {
    triggerEvent?: unknown;
    payload?: CalPayload;
  };
  const trigger = text(event.triggerEvent, 60);
  const payload = event.payload ?? (event as CalPayload);
  if (!["BOOKING_CREATED", "BOOKING_RESCHEDULED", "BOOKING_CANCELLED"].includes(trigger)) {
    return { ok: true, action: "ignored" };
  }

  return ctx.sql.tx(async (sql) => {
    const byUid = (uid: string) =>
      uid ? one<{ id: string }>(sql, `select id from meeting_requests where cal_uid = ?`, [uid]) : Promise.resolve(null);

    if (trigger === "BOOKING_CANCELLED") {
      const row = await byUid(text(payload.uid, 200));
      if (!row) return { ok: true as const, action: "unknown" };
      await sql.run(`update meeting_requests set status = 'cancelled', handled_at = ? where id = ?`, [
        ctx.now.toISOString(),
        row.id,
      ]);
      return { ok: true as const, action: "cancelled" };
    }

    const booking = readCalBooking(payload);
    if (trigger === "BOOKING_RESCHEDULED") {
      // the booking it replaces, or (if Cal.com kept the uid) itself
      const previous =
        (await byUid(text(payload.rescheduleUid, 200))) ??
        (await byUid(text(payload.fromReschedule, 200))) ??
        (await byUid(text(payload.rescheduledFromUid, 200))) ??
        (await byUid(booking.uid));
      if (previous) {
        await sql.run(
          `update meeting_requests set cal_uid = ?, starts_at = ?, minutes = ?, status = 'booked', handled_at = null
            where id = ?`,
          [booking.uid, booking.startsAt, booking.minutes, previous.id],
        );
        return { ok: true as const, action: "moved" };
      }
    }

    // a booking already received is not added twice (Cal.com may resend it)
    if (await byUid(booking.uid)) return { ok: true as const, action: "known" };
    const id = newId();
    await sql.run(
      `insert into meeting_requests (id, first_name, last_name, company, email, phone, format, starts_at,
         minutes, times, topic, locale, status, created_at, cal_uid)
       values (?, ?, ?, ?, ?, ?, 'video', ?, ?, '', ?, ?, 'booked', ?, ?)`,
      [
        id,
        booking.firstName,
        booking.lastName,
        booking.company,
        booking.email,
        booking.phone,
        booking.startsAt,
        booking.minutes,
        booking.topic,
        booking.locale,
        ctx.now.toISOString(),
        booking.uid,
      ],
    );
    await notify(sql, ctx, "meeting.new", {
      meetingId: id,
      name: `${booking.firstName} ${booking.lastName}`.trim(),
      company: booking.company,
      startsAt: booking.startsAt,
    });
    return { ok: true as const, action: "added" };
  });
}

/**
 * The team's actions on a meeting: mark a request as arranged (or back to
 * waiting), or cancel a meeting, which frees its time and can tell the
 * visitor.
 */
export async function updateMeeting(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const check = new Check(input);
  const status = check.oneOf("status", ["arranged", "pending", "cancelled"] as const);
  check.done();

  await ctx.sql.tx(async (sql) => {
    const row = await one<MeetingRow>(sql, `select * from meeting_requests where id = ?`, [String(input.id)]);
    if (!row) throw notFound();
    // a Cal.com booking is changed in Cal.com, which then tells the platform
    if (row.cal_uid) throw new ApiError(409, "calBooking");
    const now = ctx.now.toISOString();
    const done = status !== "pending";
    await sql.run(`update meeting_requests set status = ?, handled_at = ?, handled_by = ? where id = ?`, [
      status,
      done ? now : null,
      done ? admin.id : null,
      row.id,
    ]);
    // a request that is dealt with no longer needs attention on the dashboard
    if (done) {
      await sql.run(
        `update notifications set read_at = ?
          where kind = 'meeting.new' and read_at is null and detail like ?`,
        [now, `%"meetingId":"${row.id}"%`],
      );
    }
    if (status === "cancelled" && input.notify === true) {
      const locale = (isLocale(row.locale) ? row.locale : "en") as Locale;
      await mailClient(
        sql,
        ctx,
        { email: row.email, first_name: row.first_name, locale },
        "meetingCancelled",
        {
          when: row.starts_at ? meetingTime(row.starts_at, locale) : "",
          link: siteLink(ctx, locale, "meeting/"),
        },
      );
    }
  });
  return { ok: true };
}
