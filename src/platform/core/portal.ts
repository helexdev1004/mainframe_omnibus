import { monthYear, money, longDate } from "../format";
import {
  ApiError,
  Check,
  fullName,
  isObject,
  notFound,
  requireClient,
  siteLink,
  toSessionUser,
  type Ctx,
  type Input,
  type UserRow,
} from "./context";
import { newId } from "./crypto";
import { todayIn } from "./dates";
import { mailClient, mailTeam } from "./mail";
import { marketName, marketNameIn } from "./markets";
import { totalFor } from "./pricing";
import { getSettings } from "./settings";
import { one, type Sql } from "./sql";
import { requestableStarts, teamWaveRequests } from "./waveRequests";
import type {
  BookingSummary,
  PortalOverview,
  PortalWave,
  QuestionInput,
  TeamMember,
  UserStatus,
} from "./types";
import {
  activeBooking,
  closeGap,
  countedBookings,
  getWave,
  loadActivity,
  loadBooking,
  logActivity,
  notify,
  termsOf,
  toWave,
  totalOf,
  type BookingRow,
  type WaveRow,
} from "./waves";

// What a logged-in client can see and do. Everything here is scoped to the
// client's GROUP: colleagues share bookings, questions and the price.

type Client = UserRow & { group_id: string };

/** The most questions accepted in one request. */
const MAX_AT_ONCE = 30;

/**
 * A question as sent: its wording, its answers and its type and instructions
 * ("Single choice", …), which the team needs to set it up. Clients must give
 * the instructions; an admin correcting an older question need not.
 */
export function readQuestion(input: Input, check: Check, { instructions = true } = {}): QuestionInput {
  return {
    text: check.lines("text", { min: 5, max: 1500 }),
    answers: check.lines("answers", { max: 2000 }),
    instructions: check.lines("instructions", { min: instructions ? 2 : 0, max: 1500 }),
  };
}

const groupName = async (sql: Sql, id: string) =>
  (await one<{ name: string }>(sql, `select name from client_groups where id = ?`, [id]))?.name ?? "";

/* ------------------------------------------------------------------ */
/* Reading                                                             */
/* ------------------------------------------------------------------ */
export async function overview(ctx: Ctx): Promise<PortalOverview> {
  const user = await requireClient(ctx);
  const { sql } = ctx;
  const today = todayIn(ctx.now);

  const group = await one<{ name: string; vat: string }>(
    sql,
    `select name, vat from client_groups where id = ?`,
    [user.group_id],
  );
  const members = await sql.all<UserRow>(
    `select * from users where group_id = ? and status <> 'disabled' order by first_name, last_name`,
    [user.group_id],
  );

  const booked = await countedBookings(sql, `b.group_id = ? and b.status = 'active'`, [user.group_id]);
  const bookings: BookingSummary[] = [];
  for (const booking of booked) {
    const wave = await getWave(sql, booking.wave_id);
    const booker = await one<UserRow>(sql, `select * from users where id = ?`, [booking.created_by]);
    const mine = await one<{ count: number }>(
      sql,
      `select count(*) as count from questions where booking_id = ? and created_by = ?`,
      [booking.id, user.id],
    );
    if (!wave) continue;
    bookings.push({
      bookingId: booking.id,
      wave: toWave(wave, today),
      by: { id: booking.created_by, name: booker ? fullName(booker) : "" },
      questions: booking.questions,
      mine: mine?.count ?? 0,
      totalCents: totalOf(booking),
      includedQuestions: booking.included_questions,
      extraPriceCents: booking.extra_price_cents,
    });
  }
  bookings.sort((a, b) => a.wave.fieldworkStart.localeCompare(b.wave.fieldworkStart));

  // every wave whose fieldwork has not ended, and the team's own waves until
  // their results are delivered (so "Results ready" stays on the calendar)
  const waves = await sql.all<WaveRow>(
    `select * from waves w
      where w.status = 'published'
        and (w.fieldwork_end >= ?
             or (w.delivery_date >= ? and exists (
               select 1 from bookings b
                where b.wave_id = w.id and b.group_id = ? and b.status = 'active')))
      order by w.fieldwork_start, w.market`,
    [today, today, user.group_id],
  );

  return {
    today,
    user: await toSessionUser(sql, user),
    team: {
      name: group?.name ?? "",
      vat: group?.vat ?? "",
      members: members.map(
        (member): TeamMember => ({
          id: member.id,
          name: fullName(member),
          email: member.email,
          status: member.status as UserStatus,
          you: member.id === user.id,
        }),
      ),
    },
    bookings,
    waves: waves.map((wave) => toWave(wave, today)),
    waveRequests: await teamWaveRequests(sql, user.group_id, ctx.now),
    requestTerms: await requestTerms(sql, ctx.now),
  };
}

/** What "Request a wave" shows: the standard prices, by market, and the start dates allowed. */
async function requestTerms(sql: Sql, now: Date): Promise<PortalOverview["requestTerms"]> {
  const settings = await getSettings(sql);
  return {
    basePriceCents: settings.basePriceCents,
    marketPrices: settings.marketPrices,
    includedQuestions: settings.includedQuestions,
    extraPriceCents: settings.extraPriceCents,
    ...requestableStarts(now),
  };
}

async function waveFor(sql: Sql, ctx: Ctx, user: Client, id: unknown): Promise<PortalWave> {
  const today = todayIn(ctx.now);
  const wave = await getWave(sql, id);
  if (!wave) throw notFound();
  const booking = await activeBooking(sql, wave.id, user.group_id);
  // a wave that was withdrawn is still shown to a team that had booked it
  if (wave.status !== "published" && !booking) throw notFound();
  return {
    today,
    wave: toWave(wave, today),
    booking: booking ? await loadBooking(sql, booking, user.id) : null,
    activity: booking ? await loadActivity(sql, booking.id) : [],
  };
}

export async function wave(ctx: Ctx, input: Input) {
  return waveFor(ctx.sql, ctx, await requireClient(ctx), input.id);
}

/* ------------------------------------------------------------------ */
/* Booking                                                             */
/* ------------------------------------------------------------------ */
/** A published wave whose questions can still be sent, or the reason it is not. */
async function openWave(sql: Sql, ctx: Ctx, id: unknown) {
  const row = await getWave(sql, id);
  if (!row || row.status !== "published") throw notFound();
  const wave = toWave(row, todayIn(ctx.now));
  if (wave.phase !== "open") throw new ApiError(409, "closed");
  return { row, wave };
}

const insertQuestion = (
  sql: Sql,
  ctx: Ctx,
  bookingId: string,
  position: number,
  question: QuestionInput,
  userId: string,
) =>
  sql.run(
    `insert into questions (id, booking_id, position, text, answers, text_en, created_by, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId(),
      bookingId,
      position,
      question.text,
      question.answers,
      question.instructions,
      userId,
      ctx.now.toISOString(),
    ],
  );

/**
 * Books a wave for the client's group, with its first questions. If a
 * colleague got there first, this fails with "alreadyBooked": their booking
 * is the team's, and questions are added to it instead.
 */
export async function book(ctx: Ctx, input: Input): Promise<PortalWave> {
  const user = await requireClient(ctx);
  const { row, wave } = await openWave(ctx.sql, ctx, input.waveId);

  const check = new Check(input);
  const reference = check.text("reference", { min: 0, max: 80 });
  if (!check.bool("languageConfirmed")) check.fail("languageConfirmed", "confirm");
  const list = Array.isArray(input.questions) ? input.questions.slice(0, MAX_AT_ONCE) : [];
  if (!list.length) check.fail("questions", "required");
  const questions = list.map((item, index) => {
    const part = new Check(isObject(item) ? item : {}, `questions.${index}.`);
    const question = readQuestion(isObject(item) ? item : {}, part);
    check.merge(part);
    return question;
  });
  check.done();
  if (wave.maxQuestions !== null && questions.length > wave.maxQuestions) {
    throw new ApiError(409, "maxQuestions");
  }

  await ctx.sql.tx(async (sql) => {
    if (await activeBooking(sql, row.id, user.group_id)) throw new ApiError(409, "alreadyBooked");

    const bookingId = newId();
    await sql.run(
      `insert into bookings (id, wave_id, group_id, status, reference, base_price_cents,
         included_questions, extra_price_cents, created_by, created_at)
       values (?, ?, ?, 'active', ?, ?, ?, ?, ?, ?)`,
      [
        bookingId,
        row.id,
        user.group_id,
        reference,
        row.base_price_cents,
        row.included_questions,
        row.extra_price_cents,
        user.id,
        ctx.now.toISOString(),
      ],
    );
    for (const [index, question] of questions.entries()) {
      await insertQuestion(sql, ctx, bookingId, index + 1, question, user.id);
    }
    await logActivity(sql, ctx, user.id, bookingId, "booking.created", { questions: questions.length });

    const group = await groupName(sql, user.group_id);
    const actor = fullName(user);
    const totalCents = totalFor(termsOf(row), questions.length);
    const market = marketName(row.market);
    await notify(sql, ctx, "booking.new", {
      waveId: row.id,
      market: row.market,
      start: row.fieldwork_start,
      group,
      by: actor,
      questions: String(questions.length),
    });
    await mailTeam(
      sql,
      ctx,
      "team.booking",
      `New booking: ${group} booked ${market}, ${monthYear(row.fieldwork_start, "en")}`,
      [
        `${actor} (${group}) booked the omnibus wave in ${market}.`,
        `Questions: ${questions.length}\nTeam total: ${money(totalCents, "en")} excl. VAT${
          reference ? `\nClient reference: ${reference}` : ""
        }`,
        `Open the wave: ${ctx.siteUrl}/admin/?tab=waves&id=${row.id}`,
      ],
    );

    // the person who booked gets a confirmation; their colleagues are told
    const team = await sql.all<UserRow>(
      `select * from users where group_id = ? and status = 'active'`,
      [user.group_id],
    );
    for (const member of team) {
      const values = {
        actor,
        country: marketNameIn(row.market, member.locale),
        month: monthYear(row.fieldwork_start, member.locale),
        count: String(questions.length),
        price: money(totalCents, member.locale),
        date: longDate(row.questions_due, member.locale),
        link: `${siteLink(ctx, member.locale, "portal/")}?view=wave&id=${row.id}`,
      };
      await mailClient(sql, ctx, member, member.id === user.id ? "booked" : "teamBooked", values);
    }
  });

  return waveFor(ctx.sql, ctx, user, row.id);
}

/** Adds a question to the booking the client's group already has. */
export async function addQuestion(ctx: Ctx, input: Input): Promise<PortalWave> {
  const user = await requireClient(ctx);
  const { row, wave } = await openWave(ctx.sql, ctx, input.waveId);
  const check = new Check(input);
  const question = readQuestion(input, check);
  if (!check.bool("languageConfirmed")) check.fail("languageConfirmed", "confirm");
  check.done();

  await ctx.sql.tx(async (sql) => {
    const booking = await activeBooking(sql, row.id, user.group_id);
    if (!booking) throw new ApiError(409, "notBooked");
    const { count } = (await one<{ count: number }>(
      sql,
      `select count(*) as count from questions where booking_id = ?`,
      [booking.id],
    )) ?? { count: 0 };
    if (wave.maxQuestions !== null && count >= wave.maxQuestions) {
      throw new ApiError(409, "maxQuestions");
    }
    await insertQuestion(sql, ctx, booking.id, count + 1, question, user.id);
    await logActivity(sql, ctx, user.id, booking.id, "question.added", { position: count + 1 });
    await notify(sql, ctx, "questions.added", {
      waveId: row.id,
      market: row.market,
      start: row.fieldwork_start,
      group: await groupName(sql, user.group_id),
      by: fullName(user),
      questions: String(count + 1),
    });
  });

  return waveFor(ctx.sql, ctx, user, row.id);
}

type OwnQuestion = {
  id: string;
  position: number;
  created_by: string;
  booking_id: string;
  wave_id: string;
};

/** A question of the client's group that the client may change: their own, in an open wave. */
async function ownQuestion(sql: Sql, ctx: Ctx, user: Client, id: unknown) {
  const question = await one<OwnQuestion>(
    sql,
    `select q.id, q.position, q.created_by, q.booking_id, b.wave_id
       from questions q join bookings b on b.id = q.booking_id
      where q.id = ? and b.group_id = ? and b.status = 'active'`,
    [typeof id === "string" ? id : "", user.group_id],
  );
  if (!question) throw notFound();
  if (question.created_by !== user.id) throw new ApiError(403, "notYours");
  await openWave(sql, ctx, question.wave_id);
  return question;
}

export async function updateQuestion(ctx: Ctx, input: Input): Promise<PortalWave> {
  const user = await requireClient(ctx);
  const question = await ownQuestion(ctx.sql, ctx, user, input.id);
  const check = new Check(input);
  const next = readQuestion(input, check);
  check.done();

  await ctx.sql.tx(async (sql) => {
    await sql.run(
      `update questions set text = ?, answers = ?, text_en = ?, updated_at = ?, updated_by = ?
        where id = ?`,
      [next.text, next.answers, next.instructions, ctx.now.toISOString(), user.id, question.id],
    );
    await logActivity(sql, ctx, user.id, question.booking_id, "question.updated", {
      position: question.position,
    });
    // the team is told; a question changed again before they read that is
    // one notification, brought up to date, not one per change
    const detail = {
      ...(await questionNotice(sql, user, question)),
      questionId: question.id,
    };
    const unread = await one<{ id: string }>(
      sql,
      `select id from notifications where kind = 'questions.updated' and read_at is null and detail like ?`,
      [`%"questionId":"${question.id}"%`],
    );
    if (unread) {
      await sql.run(`update notifications set at = ?, detail = ? where id = ?`, [
        ctx.now.toISOString(),
        JSON.stringify(detail),
        unread.id,
      ]);
    } else {
      await notify(sql, ctx, "questions.updated", detail);
    }
  });
  return waveFor(ctx.sql, ctx, user, question.wave_id);
}

/** What the team's notification about a question says: the wave, the team, who, which question. */
async function questionNotice(sql: Sql, user: Client, question: OwnQuestion) {
  const wave = await one<{ market: string; fieldwork_start: string }>(
    sql,
    `select market, fieldwork_start from waves where id = ?`,
    [question.wave_id],
  );
  return {
    waveId: question.wave_id,
    market: wave?.market ?? "",
    start: wave?.fieldwork_start ?? "",
    group: await groupName(sql, user.group_id),
    by: fullName(user),
    position: String(question.position),
  };
}

export async function deleteQuestion(ctx: Ctx, input: Input): Promise<PortalWave> {
  const user = await requireClient(ctx);
  const question = await ownQuestion(ctx.sql, ctx, user, input.id);

  await ctx.sql.tx(async (sql) => {
    const { count } = (await one<{ count: number }>(
      sql,
      `select count(*) as count from questions where booking_id = ?`,
      [question.booking_id],
    )) ?? { count: 0 };
    // an empty booking would still hold the team's place: cancel it instead
    if (count <= 1) throw new ApiError(409, "lastQuestion");
    await sql.run(`delete from questions where id = ?`, [question.id]);
    await closeGap(sql, question.booking_id, question.position);
    await logActivity(sql, ctx, user.id, question.booking_id, "question.removed", {
      position: question.position,
    });
    await notify(sql, ctx, "questions.removed", {
      ...(await questionNotice(sql, user, question)),
      questions: String(count - 1),
    });
  });
  return waveFor(ctx.sql, ctx, user, question.wave_id);
}

export async function cancelBookingRow(sql: Sql, ctx: Ctx, booking: BookingRow, actor: UserRow) {
  await sql.run(
    `update bookings set status = 'cancelled', cancelled_at = ?, cancelled_by = ? where id = ?`,
    [ctx.now.toISOString(), actor.id, booking.id],
  );
  await logActivity(sql, ctx, actor.id, booking.id, "booking.cancelled");
}

/** Only the person who booked can cancel, and only while questions are open. */
export async function cancelBooking(ctx: Ctx, input: Input) {
  const user = await requireClient(ctx);
  const { row } = await openWave(ctx.sql, ctx, input.waveId);

  await ctx.sql.tx(async (sql) => {
    const booking = await activeBooking(sql, row.id, user.group_id);
    if (!booking) throw new ApiError(409, "notBooked");
    if (booking.created_by !== user.id) throw new ApiError(403, "forbidden");
    await cancelBookingRow(sql, ctx, booking, user);

    const group = await groupName(sql, user.group_id);
    const market = marketName(row.market);
    await notify(sql, ctx, "booking.cancelled", {
      waveId: row.id,
      market: row.market,
      start: row.fieldwork_start,
      group,
      by: fullName(user),
    });
    await mailTeam(
      sql,
      ctx,
      "team.cancelled",
      `Booking cancelled: ${group}, ${market}, ${monthYear(row.fieldwork_start, "en")}`,
      [
        `${fullName(user)} (${group}) cancelled the booking of the omnibus wave in ${market}.`,
        `Open the wave: ${ctx.siteUrl}/admin/?tab=waves&id=${row.id}`,
      ],
    );

    // the whole team shares the booking: everyone is told (the one who
    // cancelled, as a confirmation)
    const team = await sql.all<UserRow>(
      `select * from users where group_id = ? and status = 'active'`,
      [user.group_id],
    );
    for (const member of team) {
      await mailClient(sql, ctx, member, "teamCancelled", {
        actor: fullName(user),
        country: marketNameIn(row.market, member.locale),
        month: monthYear(row.fieldwork_start, member.locale),
        link: `${siteLink(ctx, member.locale, "portal/")}?view=wave&id=${row.id}`,
      });
    }
  });
  return waveFor(ctx.sql, ctx, user, row.id);
}
