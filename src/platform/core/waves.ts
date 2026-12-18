import { fullName, type Ctx } from "./context";
import { newId } from "./crypto";
import { phaseOf } from "./dates";
import { priceOfQuestion, totalFor } from "./pricing";
import { one, type Sql } from "./sql";
import type {
  Activity,
  ActivityKind,
  Booking,
  NotificationKind,
  Question,
  Wave,
  WaveStatus,
  WaveType,
} from "./types";

// Rows of the waves, bookings and questions tables, and their shape in the API.

export type WaveRow = {
  id: string;
  market: string;
  type: WaveType;
  status: WaveStatus;
  questions_due: string;
  fieldwork_start: string;
  fieldwork_end: string;
  delivery_date: string;
  sample_size: number;
  base_price_cents: number;
  included_questions: number;
  extra_price_cents: number;
  max_questions: number | null;
  languages: string;
  notes: string;
};

export function toWave(row: WaveRow, today: string): Wave {
  const dates = {
    questionsDue: row.questions_due,
    fieldworkStart: row.fieldwork_start,
    fieldworkEnd: row.fieldwork_end,
    deliveryDate: row.delivery_date,
  };
  return {
    id: row.id,
    market: row.market,
    type: row.type,
    status: row.status,
    ...dates,
    sampleSize: row.sample_size,
    basePriceCents: row.base_price_cents,
    includedQuestions: row.included_questions,
    extraPriceCents: row.extra_price_cents,
    maxQuestions: row.max_questions,
    languages: row.languages.split(",").filter(Boolean),
    notes: row.notes,
    phase: phaseOf(dates, today),
  };
}

export const getWave = (sql: Sql, id: unknown) =>
  one<WaveRow>(sql, `select * from waves where id = ?`, [typeof id === "string" ? id : ""]);

export type BookingRow = {
  id: string;
  wave_id: string;
  group_id: string;
  status: "active" | "cancelled";
  reference: string;
  base_price_cents: number;
  included_questions: number;
  extra_price_cents: number;
  created_by: string;
  created_at: string;
  cancelled_at: string | null;
};

export const termsOf = (row: {
  base_price_cents: number;
  included_questions: number;
  extra_price_cents: number;
}) => ({
  basePriceCents: row.base_price_cents,
  includedQuestions: row.included_questions,
  extraPriceCents: row.extra_price_cents,
});

export const activeBooking = (sql: Sql, waveId: string, groupId: string) =>
  one<BookingRow>(
    sql,
    `select * from bookings where wave_id = ? and group_id = ? and status = 'active'`,
    [waveId, groupId],
  );

type QuestionRow = {
  id: string;
  position: number;
  text: string;
  answers: string;
  text_en: string;
  created_by: string;
  created_at: string;
  updated_at: string | null;
  first_name: string;
  last_name: string;
};

/** A booking with its questions, as seen by `viewerId` (null for an admin). */
export async function loadBooking(sql: Sql, row: BookingRow, viewerId: string | null): Promise<Booking> {
  const terms = termsOf(row);
  const rows = await sql.all<QuestionRow>(
    `select q.*, u.first_name, u.last_name
       from questions q join users u on u.id = q.created_by
      where q.booking_id = ? order by q.position`,
    [row.id],
  );
  const questions: Question[] = rows.map((question) => ({
    id: question.id,
    position: question.position,
    text: question.text,
    answers: question.answers,
    instructions: question.text_en,
    by: { id: question.created_by, name: fullName(question) },
    createdAt: question.created_at,
    updatedAt: question.updated_at,
    mine: question.created_by === viewerId,
    priceCents: priceOfQuestion(terms, question.position),
  }));
  const booker = await one<{ first_name: string; last_name: string }>(
    sql,
    `select first_name, last_name from users where id = ?`,
    [row.created_by],
  );
  return {
    id: row.id,
    waveId: row.wave_id,
    status: row.status,
    reference: row.reference,
    by: { id: row.created_by, name: booker ? fullName(booker) : "" },
    createdAt: row.created_at,
    mine: row.created_by === viewerId,
    ...terms,
    questions,
    totalCents: totalFor(terms, questions.length),
  };
}

export async function loadActivity(sql: Sql, bookingId: string): Promise<Activity[]> {
  const rows = await sql.all<{
    id: string;
    at: string;
    kind: ActivityKind;
    detail: string;
    first_name: string;
    last_name: string;
  }>(
    `select a.id, a.at, a.kind, a.detail, u.first_name, u.last_name
       from activity a join users u on u.id = a.actor_id
      where a.booking_id = ? order by a.at desc, a.rowid desc limit 60`,
    [bookingId],
  );
  return rows.map((row) => ({
    id: row.id,
    at: row.at,
    actor: fullName(row),
    kind: row.kind,
    detail: JSON.parse(row.detail) as Activity["detail"],
  }));
}

export const logActivity = (
  sql: Sql,
  ctx: Ctx,
  actorId: string,
  bookingId: string,
  kind: ActivityKind,
  detail: Record<string, string | number> = {},
) =>
  sql.run(
    `insert into activity (id, at, actor_id, booking_id, kind, detail) values (?, ?, ?, ?, ?, ?)`,
    [newId(), ctx.now.toISOString(), actorId, bookingId, kind, JSON.stringify(detail)],
  );

/** Puts something in the admin dashboard's inbox. */
export const notify = (sql: Sql, ctx: Ctx, kind: NotificationKind, detail: Record<string, string>) =>
  sql.run(`insert into notifications (id, at, kind, detail) values (?, ?, ?, ?)`, [
    newId(),
    ctx.now.toISOString(),
    kind,
    JSON.stringify(detail),
  ]);

/** Closes the gap a removed question leaves, so positions stay 1, 2, 3… */
export const closeGap = (sql: Sql, bookingId: string, position: number) =>
  sql.run(`update questions set position = position - 1 where booking_id = ? and position > ?`, [
    bookingId,
    position,
  ]);

/** Bookings with their number of questions: the basis of every total. */
export type CountedBooking = BookingRow & { questions: number };

export const countedBookings = (sql: Sql, where = "1 = 1", args: (string | number | null)[] = []) =>
  sql.all<CountedBooking>(
    `select b.*, (select count(*) from questions q where q.booking_id = b.id) as questions
       from bookings b where ${where}`,
    args,
  );

export const totalOf = (booking: CountedBooking) => totalFor(termsOf(booking), booking.questions);
