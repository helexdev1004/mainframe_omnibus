import * as accounts from "./accounts";
import * as admin from "./admin";
import * as meetings from "./meetings";
import type { Ctx } from "./context";
import { hashPassword, newId, newSecret, sha256 } from "./crypto";
import { DEMO_PASSWORD, SAMPLE_PEOPLE } from "../demo/accounts";
import { addDays, monthStart, todayIn } from "./dates";
import { demoInField, demoMonth, demoSchedule } from "./demoSchedule";
import * as portal from "./portal";
import { DEFAULT_SETTINGS, saveSettings } from "./settings";
import { one, type Sql } from "./sql";
import type { Wave } from "./types";

export { demoSchedule };

/* ------------------------------------------------------------------ */
/* What every installation needs                                       */
/* ------------------------------------------------------------------ */
export async function ensureSettings(sql: Sql) {
  if (!(await one(sql, `select key from settings limit 1`))) await saveSettings(sql, DEFAULT_SETTINGS);
}

/**
 * Makes sure there is an admin account for `admin.email` (set up from the
 * server's ADMIN_EMAIL and ADMIN_PASSWORD). An existing account with that
 * address is left as it is: its password is not reset on every start.
 */
export async function ensureAdmin(
  ctx: Ctx,
  admin: { email: string; password: string; firstName: string; lastName: string },
) {
  if (await one(ctx.sql, `select id from users where email = ?`, [admin.email.toLowerCase()])) return false;
  await insertUser(ctx, { ...admin, role: "admin", groupId: null, locale: "en" });
  return true;
}

async function insertUser(
  ctx: Ctx,
  user: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: "admin" | "client";
    groupId: string | null;
    locale: string;
  },
) {
  const id = newId();
  await ctx.sql.run(
    `insert into users (id, email, first_name, last_name, role, status, group_id, password_hash,
       locale, created_at)
     values (?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`,
    [
      id,
      user.email.toLowerCase(),
      user.firstName,
      user.lastName,
      user.role,
      user.groupId,
      await hashPassword(user.password, ctx.passwordIterations),
      user.locale,
      ctx.now.toISOString(),
    ],
  );
  return id;
}

async function insertWave(ctx: Ctx, wave: Wave) {
  await ctx.sql.run(
    `insert or ignore into waves (id, market, type, status, questions_due, fieldwork_start,
       fieldwork_end, delivery_date, sample_size, base_price_cents, included_questions,
       extra_price_cents, max_questions, languages, notes, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      wave.id,
      wave.market,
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
      wave.languages.join(","),
      wave.notes,
      ctx.now.toISOString(),
    ],
  );
}

/**
 * Keeps the demo's calendar rolling: adds the demo waves of any coming month
 * that has none at all. Months an admin has touched are left alone.
 */
export async function extendDemoSchedule(ctx: Ctx) {
  const today = todayIn(ctx.now);
  let added = 0;
  for (let offset = 0; offset < 4; offset++) {
    const first = monthStart(today, offset);
    const next = monthStart(today, offset + 1);
    const existing = await one(
      ctx.sql,
      `select id from waves where fieldwork_start >= ? and fieldwork_start < ? limit 1`,
      [first, next],
    );
    if (existing) continue;
    for (const wave of demoMonth(today, offset)) await insertWave(ctx, wave);
    added++;
  }
  return added > 0;
}

/* ------------------------------------------------------------------ */
/* The demonstration data                                              */
/* ------------------------------------------------------------------ */
// the sample people's addresses are listed in ../demo/accounts.ts
export { DEMO_PASSWORD };

/** Acts as a user for the length of `work`, the way a logged-in request would. */
async function as<T>(ctx: Ctx, userId: string, work: (ctx: Ctx) => Promise<T>) {
  const secret = newSecret();
  await ctx.sql.run(`insert into sessions (hash, user_id, created_at, expires_at) values (?, ?, ?, ?)`, [
    await sha256(secret),
    userId,
    ctx.now.toISOString(),
    new Date(ctx.now.getTime() + 60_000).toISOString(),
  ]);
  try {
    return await work({ ...ctx, session: secret, out: {} });
  } finally {
    await ctx.sql.run(`delete from sessions where hash = ?`, [await sha256(secret)]);
  }
}

/**
 * Fills an empty database with a small, believable world: an admin, two
 * client companies, requests waiting for approval, a calendar of waves, and
 * bookings that show the team pricing. Everything a client does is done
 * through the same functions the pages call, so the notifications, emails
 * and activity logs are the real ones.
 */
export async function seedDemo(ctx: Ctx) {
  const { sql } = ctx;
  const today = todayIn(ctx.now);
  const group = async (name: string, vat: string) => {
    const id = newId();
    await sql.run(`insert into client_groups (id, name, vat, created_at) values (?, ?, ?, ?)`, [
      id,
      name,
      vat,
      ctx.now.toISOString(),
    ]);
    return id;
  };
  const user = (
    email: string,
    firstName: string,
    lastName: string,
    groupId: string | null,
    locale = "en",
  ) =>
    insertUser(ctx, {
      email,
      password: DEMO_PASSWORD,
      firstName,
      lastName,
      role: groupId ? "client" : "admin",
      groupId,
      locale,
    });

  const adminId = await user(SAMPLE_PEOPLE.alex, "Alex", "Morgan", null);
  const northwind = await group("Northwind Foods", "DE811907980");
  const helio = await group("Helio Mobility", "IT07643520567");
  const anna = await user(SAMPLE_PEOPLE.anna, "Anna", "Keller", northwind);
  const marc = await user(SAMPLE_PEOPLE.marc, "Marc", "Dubois", northwind);
  const sofia = await user(SAMPLE_PEOPLE.sofia, "Sofia", "Rossi", helio);

  // the calendar, plus one wave that is in field right now
  for (const wave of demoSchedule(today)) await insertWave(ctx, wave);
  const inField = demoInField(today);
  await insertWave(ctx, inField);

  // Bookings are made "in the past" for the wave already in field.
  const earlier: Ctx = { ...ctx, now: new Date(`${addDays(inField.questionsDue, -3)}T09:12:00Z`) };
  await as(earlier, anna, (session) =>
    portal.book(session, {
      waveId: inField.id,
      reference: "PO-2291",
      languageConfirmed: true,
      questions: [
        {
          text: "Parmi les marques de céréales suivantes, lesquelles connaissez-vous, ne serait-ce que de nom ?",
          answers: "Northwind Crunch\nKellogg's\nNestlé Fitness\nJordans\nAucune de ces marques",
          textEn: "Which of the following cereal brands have you heard of, even if only by name?",
        },
        {
          text: "À quelle fréquence prenez-vous un petit-déjeuner à la maison ?",
          answers: "Tous les jours\nPlusieurs fois par semaine\nUne fois par semaine\nMoins souvent\nJamais",
          textEn: "How often do you have breakfast at home?",
        },
      ],
    }),
  );

  // The team-pricing example: Anna books Germany with three questions (the
  // base price); Marc adds a fourth, which costs only the extra price.
  const open = demoSchedule(today).filter((wave) => wave.phase === "open");
  const germany = open.find((wave) => wave.type === "standard" && wave.market === "de") ??
    open.find((wave) => wave.type === "standard");
  if (germany) {
    const german = germany.market === "de";
    await as(ctx, anna, (session) =>
      portal.book(session, {
        waveId: germany.id,
        reference: "PO-2318",
        languageConfirmed: true,
        questions: [
          {
            text: german
              ? "Wie häufig kaufen Sie Frühstückscerealien für Ihren Haushalt?"
              : "How often do you buy breakfast cereals for your household?",
            answers: german
              ? "Mindestens einmal pro Woche\nZwei- bis dreimal im Monat\nEinmal im Monat\nSeltener\nNie"
              : "At least once a week\nTwo or three times a month\nOnce a month\nLess often\nNever",
            textEn: "How often do you buy breakfast cereals for your household?",
          },
          {
            text: german
              ? "Welche der folgenden Eigenschaften sind Ihnen beim Kauf von Cerealien am wichtigsten?"
              : "Which of the following matter most to you when buying cereals?",
            answers: german
              ? "Geschmack\nPreis\nWenig Zucker\nBio-Qualität\nMarke\nVerpackungsgröße"
              : "Taste\nPrice\nLow sugar\nOrganic\nBrand\nPack size",
            textEn: "Which of the following matter most to you when buying cereals?",
          },
          {
            text: german
              ? "Wie wahrscheinlich ist es, dass Sie in den nächsten drei Monaten eine neue Cerealienmarke ausprobieren?"
              : "How likely are you to try a new cereal brand in the next three months?",
            answers: german
              ? "Sehr wahrscheinlich\nEher wahrscheinlich\nEher unwahrscheinlich\nSehr unwahrscheinlich"
              : "Very likely\nFairly likely\nFairly unlikely\nVery unlikely",
            textEn: "How likely are you to try a new cereal brand in the next three months?",
          },
        ],
      }),
    );
    await as(ctx, marc, (session) =>
      portal.addQuestion(session, {
        waveId: germany.id,
        languageConfirmed: true,
        text: german
          ? "Was fällt Ihnen spontan ein, wenn Sie an die Marke Northwind denken?"
          : "What comes to mind first when you think of the Northwind brand?",
        answers: "",
        textEn: "What comes to mind first when you think of the Northwind brand?",
      }),
    );
  }

  // A second company, with a booking of its own in a market whose language
  // the sample question is written in.
  const theirs = open.find((wave) => ["gb", "ie", "it"].includes(wave.market));
  if (theirs) {
    const italian = theirs.market === "it";
    await as(ctx, sofia, (session) =>
      portal.book(session, {
        waveId: theirs.id,
        reference: "",
        languageConfirmed: true,
        questions: [
          {
            text: italian
              ? "Quali di questi mezzi ha utilizzato per spostarsi in città nell'ultimo mese?"
              : "Which of these ways of getting around town have you used in the past month?",
            answers: italian
              ? "Auto propria\nMezzi pubblici\nMonopattino in sharing\nBicicletta in sharing\nTaxi o ride-hailing\nNessuno di questi"
              : "Own car\nPublic transport\nShared e-scooter\nShared bicycle\nTaxi or ride-hailing\nNone of these",
            textEn: italian
              ? "Which of these ways of getting around town have you used in the past month?"
              : "",
          },
        ],
      }),
    );
  }

  // Requests waiting for an admin: a colleague of an existing client (same
  // VAT number, so the dashboard suggests their group) and a new company.
  await accounts.requestAccess(
    { ...ctx, out: {} },
    {
      firstName: "Tom",
      lastName: "Becker",
      company: "Northwind Foods GmbH",
      email: SAMPLE_PEOPLE.tom,
      vat: "DE811907980",
      locale: "de",
    },
  );
  await accounts.requestAccess(
    { ...ctx, out: {} },
    {
      firstName: "Elif",
      lastName: "Yılmaz",
      company: "Bosphorus Retail A.Ş.",
      email: SAMPLE_PEOPLE.elif,
      vat: "TR4930255801",
      locale: "tr",
    },
  );

  // a prospect who booked a meeting in the calendar: the third free time,
  // so the first ones stay free for whoever tries the demo. Only when the
  // platform's own calendar is used: with a booking page (Cal.com, the
  // default) there are no free times here, and no sample meeting.
  const free = (await meetings.slots(ctx)).days.flatMap((day) => day.times);
  if (free.length > 2) {
    await meetings.requestMeeting(
      { ...ctx, out: {} },
      {
        firstName: "Lena",
        lastName: "Novak",
        company: "Adriatic Beverages d.o.o.",
        email: SAMPLE_PEOPLE.lena,
        phone: "+386 1 234 5678",
        format: "video",
        startsAt: free[2].startsAt,
        topic:
          "We are launching a new soft drink in Slovenia, Croatia and Serbia in spring and would like to track brand awareness before and after the launch.",
        locale: "en",
      },
    );
  }

  // one manually invited user, to show the "invited" state
  await as(ctx, adminId, (session) =>
    admin.createUserByAdmin(session, {
      email: SAMPLE_PEOPLE.luca,
      firstName: "Luca",
      lastName: "Bianchi",
      role: "client",
      groupId: helio,
      locale: "it",
    }),
  );
}
