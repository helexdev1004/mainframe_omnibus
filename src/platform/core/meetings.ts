import { isLocale } from "@/i18n/config";
import { isName } from "@/lib/validation";
import { Check, fullName, limit, notFound, requireAdmin, type Ctx, type Input } from "./context";
import { newId } from "./crypto";
import { mailClient, mailTeam } from "./mail";
import { one } from "./sql";
import type { AdminMeeting } from "./types";
import { notify } from "./waves";

// "Book a meeting": a visitor asks to meet the team. The team is emailed and
// sees the request on the admin dashboard, answers the visitor by email to
// agree a time, and marks the request as arranged.

/** Digits, spaces and + ( ) - . : what phone numbers are written with. */
const PHONE = /^\+?[\d\s().-]{6,30}$/;

export const isPhone = (value: string) => PHONE.test(value.trim()) && /\d{6}/.test(value.replace(/\D/g, ""));

const FORMATS = { video: "Video call", phone: "Phone call" } as const;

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
  const times = check.text("times", { min: 0, max: 300 });
  const topic = check.lines("topic", { max: 2000 });
  const locale = isLocale(String(input.locale)) ? String(input.locale) : "en";
  check.done();

  await ctx.sql.tx(async (sql) => {
    const id = newId();
    await sql.run(
      `insert into meeting_requests (id, first_name, last_name, company, email, phone, format, times,
         topic, locale, status, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [id, firstName, lastName, company, email, phone, format, times, topic, locale, ctx.now.toISOString()],
    );
    const name = `${firstName} ${lastName}`;
    await notify(sql, ctx, "meeting.new", { meetingId: id, name, company });
    await mailTeam(sql, ctx, "team.meeting", `Meeting request: ${name}, ${company}`, [
      `${name} (${company}) would like to meet the mainframe team.`,
      [
        `Email: ${email}`,
        phone && `Phone: ${phone}`,
        `Format: ${FORMATS[format]}`,
        times && `When suits them: ${times}`,
      ]
        .filter(Boolean)
        .join("\n"),
      ...(topic ? [`What they would like to discuss:\n${topic}`] : []),
      `Reply to ${email} to agree a time, then mark the request as arranged: ${ctx.siteUrl}/admin/?tab=meetings`,
    ]);
    await mailClient(sql, ctx, { email, first_name: firstName, locale }, "meetingReceived");
  });

  return { ok: true };
}

type MeetingRow = {
  id: string;
  first_name: string;
  last_name: string;
  company: string;
  email: string;
  phone: string;
  format: "video" | "phone";
  times: string;
  topic: string;
  locale: string;
  status: "pending" | "arranged";
  created_at: string;
  handled_at: string | null;
  handler_first: string | null;
  handler_last: string | null;
};

export async function meetings(ctx: Ctx): Promise<{ meetings: AdminMeeting[] }> {
  await requireAdmin(ctx);
  const rows = await ctx.sql.all<MeetingRow>(
    `select m.*, u.first_name as handler_first, u.last_name as handler_last
       from meeting_requests m left join users u on u.id = m.handled_by
      order by (m.status = 'pending') desc, m.created_at desc limit 300`,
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
      times: row.times,
      topic: row.topic,
      locale: row.locale,
      status: row.status,
      createdAt: row.created_at,
      handledAt: row.handled_at,
      handledBy: row.handler_first
        ? fullName({ first_name: row.handler_first, last_name: row.handler_last ?? "" })
        : null,
    })),
  };
}

/** Marks a request as arranged, or as waiting again. */
export async function updateMeeting(ctx: Ctx, input: Input) {
  const admin = await requireAdmin(ctx);
  const check = new Check(input);
  const status = check.oneOf("status", ["arranged", "pending"] as const);
  check.done();

  await ctx.sql.tx(async (sql) => {
    const id = String(input.id);
    if (!(await one(sql, `select id from meeting_requests where id = ?`, [id]))) throw notFound();
    const now = ctx.now.toISOString();
    await sql.run(`update meeting_requests set status = ?, handled_at = ?, handled_by = ? where id = ?`, [
      status,
      status === "arranged" ? now : null,
      status === "arranged" ? admin.id : null,
      id,
    ]);
    // a request that is dealt with no longer needs attention on the dashboard
    if (status === "arranged") {
      await sql.run(
        `update notifications set read_at = ?
          where kind = 'meeting.new' and read_at is null and detail like ?`,
        [now, `%"meetingId":"${id}"%`],
      );
    }
  });
  return { ok: true };
}
