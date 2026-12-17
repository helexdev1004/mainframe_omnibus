// The platform's rules, exercised through its API on both databases it runs
// on: sql.js (the in-browser demo) and libSQL (a server).
//
//   npm test

import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import initSqlJs from "sql.js";
import { fill, getDictionary } from "../src/i18n";
import { LOCALES } from "../src/i18n/config";
import type { Ctx } from "../src/platform/core/context";
import { addDays, phaseOf, todayIn } from "../src/platform/core/dates";
import { breakdown, DEFAULT_TERMS, priceOfQuestion, totalFor } from "../src/platform/core/pricing";
import { emailHtml } from "../src/platform/core/emailHtml";
import { flushMail, mailClient } from "../src/platform/core/mail";
import * as meetings from "../src/platform/core/meetings";
import { isFromCal } from "../src/platform/server/cal";
import { handle } from "../src/platform/core/router";
import { migrate } from "../src/platform/core/schema";
import { DEMO_PASSWORD, demoSchedule, ensureSettings, extendDemoSchedule, seedDemo } from "../src/platform/core/seed";
import type { Sql } from "../src/platform/core/sql";
import type {
  AdminBookings,
  AdminClients,
  AdminDashboard,
  AdminEmail,
  AdminMeeting,
  AdminRequests,
  MeetingSlots,
  Settings,
  AdminWaveDetail,
  Me,
  PortalOverview,
  PortalWave,
  PublicWaves,
} from "../src/platform/core/types";
import { SAMPLE_PEOPLE } from "../src/platform/demo/accounts";
import { sqlJs } from "../src/platform/demo/sqljs";
import { openLibsql } from "../src/platform/server/libsql";
import { money } from "../src/platform/format";

/* ------------------------------------------------------------------ */
/* Pure rules                                                          */
/* ------------------------------------------------------------------ */
describe("pricing", () => {
  const terms = DEFAULT_TERMS.standard;

  test("the first three questions cost 470.00 € together", () => {
    assert.equal(totalFor(terms, 0), 0);
    assert.equal(totalFor(terms, 1), 47_000);
    assert.equal(totalFor(terms, 3), 47_000);
  });

  test("each further question costs 95.00 €", () => {
    assert.equal(totalFor(terms, 4), 56_500);
    assert.equal(totalFor(terms, 6), 47_000 + 3 * 9_500);
    assert.equal(priceOfQuestion(terms, 1), 47_000);
    assert.equal(priceOfQuestion(terms, 2), 0);
    assert.equal(priceOfQuestion(terms, 4), 9_500);
    assert.deepEqual(breakdown(terms, 5), {
      baseCents: 47_000,
      extraCount: 2,
      extraCents: 19_000,
      totalCents: 66_000,
    });
  });

  test("a free wave's first 5 questions cost nothing; each further one 95.00 €", () => {
    assert.equal(totalFor(DEFAULT_TERMS.free, 5), 0);
    assert.equal(totalFor(DEFAULT_TERMS.free, 6), 9_500);
    assert.equal(totalFor(DEFAULT_TERMS.free, 8), 3 * 9_500);
    assert.equal(DEFAULT_TERMS.free.maxQuestions, null);
  });

  test("only requests signed with the webhook's secret count as Cal.com's", () => {
    // the example from Hookdeck's guide to Cal.com webhooks
    const secret = "cal-com-test-secret";
    const body = '{"triggerEvent":"BOOKING_CREATED","createdAt":"2024-01-01T00:00:00.000Z","payload":{"uid":"abc123"}}';
    const signature = createHmac("sha256", secret).update(body).digest("hex");
    assert.equal(isFromCal(body, signature, secret), true);
    assert.equal(isFromCal(body, signature.toUpperCase(), secret), true);
    assert.equal(isFromCal(`${body} `, signature, secret), false);
    assert.equal(isFromCal(body, signature, "another-secret"), false);
    assert.equal(isFromCal(body, "no-secret-provided", secret), false);
    assert.equal(isFromCal(body, null, secret), false);
    assert.equal(isFromCal(body, signature, undefined), false);
  });

  test("prices are written the client's way in English", () => {
    assert.equal(money(47_000, "en"), "470.00 €");
    assert.equal(money(123_456_00, "en"), "123,456.00 €");
    assert.match(money(47_000, "de"), /^470,00\s€$/);
  });
});

describe("the designed emails", () => {
  const html = emailHtml({
    lang: "en",
    subject: "New access request: <b>Eve</b> & Co",
    paragraphs: [
      "Eve <script>alert(1)</script> has requested access.",
      "Company: Eve & Co\nEmail: eve@example.test",
      "Review the request and assign a client group: https://example.test/admin/?tab=requests&x=1",
    ],
    signature: "mainframe omnibus platform",
    button: "Review the request",
    copyLink: "If the button does not work, copy this link into your browser:",
    tagline: "tagline",
    siteUrl: "https://example.test/",
  });

  test("a paragraph ending in a link becomes its sentence and a button", () => {
    assert.match(html, /Review the request and assign a client group\.<\/p>/);
    assert.match(html, /<a href="https:\/\/example\.test\/admin\/\?tab=requests&amp;x=1"[^>]*>Review the request&nbsp;&rarr;<\/a>/);
  });

  test("every client email, in every language, fills all its blanks and has a button for its link", () => {
    const values = {
      name: "Anna", company: "Acme", link: "https://example.test/x", days: "7", country: "Germany",
      month: "January 2027", count: "3", price: "470.00 €", date: "18 January 2027", when: "18 January 2027, 10:00",
      how: "We will call you.", actor: "Marc Dubois", note: "", due: "4 May 2027",
      fieldwork: "10 May 2027 – 19 May 2027", delivery: "26 May 2027",
    };
    for (const locale of LOCALES) {
      const copy = getDictionary(locale).emails;
      const buttons = copy.buttons as Record<string, string>;
      for (const [name, template] of Object.entries(copy)) {
        if (!template || typeof template !== "object" || !("subject" in template)) continue;
        const where = `${locale} ${name}`;
        const subject = fill(template.subject, values);
        const paragraphs = template.body.map((paragraph) => fill(paragraph, values)).filter((text) => text.trim());
        assert.doesNotMatch([subject, ...paragraphs].join("\n"), /\{\w+\}/, where);
        const html = emailHtml({ lang: locale, subject, paragraphs, signature: copy.signature, button: buttons[name], copyLink: copy.copyLink, tagline: "t", siteUrl: "https://example.test" });
        assert.doesNotMatch(html, /\{\w+\}/, where);
        if (template.body.some((paragraph) => paragraph.includes("{link}"))) {
          assert.ok(buttons[name], `${where}: a button label`);
          assert.ok(html.includes(`${buttons[name].replace(/&/g, "&amp;")}&nbsp;&rarr;`), `${where}: the button`);
        }
      }
    }
  });

  test("lines of facts become a table, and what people typed cannot add markup", () => {
    assert.match(html, />Company<\/td>\s*<td[^>]*>Eve &amp; Co<\/td>/);
    assert.ok(!html.includes("<script>") && !html.includes("<b>Eve"));
    assert.match(html, /&lt;b&gt;Eve&lt;\/b&gt; &amp; Co/);
    assert.match(html, /src="https:\/\/example\.test\/email\/ribbon\.jpg"/);
  });
});

describe("a wave's phases", () => {
  const wave = {
    questionsDue: "2027-01-11",
    fieldworkStart: "2027-01-18",
    fieldworkEnd: "2027-01-27",
    deliveryDate: "2027-02-03",
  };
  test("follow its four dates", () => {
    assert.equal(phaseOf(wave, "2027-01-11"), "open");
    assert.equal(phaseOf(wave, "2027-01-12"), "closed");
    assert.equal(phaseOf(wave, "2027-01-18"), "field");
    assert.equal(phaseOf(wave, "2027-01-27"), "field");
    assert.equal(phaseOf(wave, "2027-01-28"), "processing");
    assert.equal(phaseOf(wave, "2027-02-03"), "delivered");
  });

  test("the demo calendar always has waves open for booking", () => {
    for (const today of ["2026-12-13", "2027-01-01", "2027-01-31", "2027-02-28", "2027-07-15"]) {
      const open = demoSchedule(today).filter((item) => item.phase === "open");
      assert.ok(open.length >= 12, `${today}: ${open.length} open`);
      assert.ok(open.some((item) => item.type === "free"));
    }
  });
});

/* ------------------------------------------------------------------ */
/* The API, on each database                                           */
/* ------------------------------------------------------------------ */
const NOW = new Date("2026-12-13T10:00:00Z");
const scratch = mkdtempSync(join(tmpdir(), "omnibus-test-"));
const closers: (() => void)[] = [];
after(() => {
  for (const close of closers) close();
  try {
    rmSync(scratch, { recursive: true, force: true });
  } catch {
    // Windows can keep a database file locked for a moment; it is in the temp folder
  }
});

const databases: Record<string, () => Promise<Sql>> = {
  "sql.js": async () => sqlJs(new (await initSqlJs()).Database()),
  libsql: async () => {
    const { sql, client } = openLibsql(`file:${join(scratch, `${Date.now()}.db`).replace(/\\/g, "/")}`);
    closers.push(() => client.close());
    return sql;
  },
};

describe("a database made before the designed emails", () => {
  test("gains a column for them and keeps its emails", async () => {
    const sql = sqlJs(new (await initSqlJs()).Database());
    await sql.run(`create table emails (
      id text primary key, at text not null, to_addr text not null, subject text not null,
      body text not null, kind text not null,
      status text not null check (status in ('sent', 'logged', 'failed')), error text not null default ''
    )`);
    await sql.run(
      `insert into emails (id, at, to_addr, subject, body, kind, status)
       values ('old', '2026-12-01T10:00:00.000Z', 'anna@example.test', 'Welcome', 'Hello', 'invite', 'sent')`,
    );
    await migrate(sql);
    await migrate(sql); // and running it again changes nothing
    const rows = await sql.all<{ subject: string; html: string }>(`select subject, html from emails`);
    assert.deepEqual(rows, [{ subject: "Welcome", html: "" }]);
  });
});

for (const [name, open] of Object.entries(databases)) {
  describe(`the platform on ${name}`, async () => {
    const sql = await open();
    const base = (session: string | null = null, now = NOW): Ctx => ({
      sql,
      now,
      session,
      ip: "test",
      siteUrl: "https://example.test",
      demo: true,
      passwordIterations: 1000,
      deliver: null,
      outbox: [],
      out: {},
    });

    /** Calls the API as a visitor would. Returns the data, or throws the error code. */
    const call = async <T>(session: string | null, route: string, input: object = {}, now = NOW) => {
      const [method, path] = route.split(" ");
      const ctx = base(session, now);
      const response = await handle(ctx, {
        method,
        path,
        query: method === "GET" ? (input as Record<string, string>) : {},
        body: method === "POST" ? input : undefined,
      });
      if (response.status !== 200) {
        const failure = (response.body as { error: { code: string; fields?: object } }).error;
        throw Object.assign(new Error(failure.code), failure);
      }
      return { data: response.body as T, session: ctx.out.session };
    };
    const fails = (code: string, work: Promise<unknown>) =>
      assert.rejects(work, (error: Error) => error.message === code, `expected "${code}"`);
    const signIn = async (email: string, password = DEMO_PASSWORD) => {
      const { session } = await call<Me>(null, "POST /auth/login", { email, password });
      assert.ok(session?.secret);
      return session.secret;
    };
    const lastEmail = async (to: string) => {
      const [email] = await sql.all<{ subject: string; body: string; kind: string }>(
        `select subject, body, kind from emails where to_addr = ? order by rowid desc limit 1`,
        [to],
      );
      return email;
    };

    await migrate(sql);
    await ensureSettings(sql);
    await seedDemo(base());

    let admin = "";
    let anna = "";
    let marc = "";
    let sofia = "";
    // Some tests move the clock forward, which ends the sessions made before:
    // each test starts by logging in again.
    const everyone = async () => {
      admin = await signIn("alex.morgan@mainframe.eu");
      anna = await signIn("anna.keller@northwind-foods.de");
      sofia = await signIn("sofia.rossi@heliomobility.it");
    };

    test("the demo data is there", async () => {
      await everyone();

      const { data } = await call<AdminDashboard>(admin, "GET /admin/dashboard");
      assert.equal(data.stats.pendingRequests, 2);
      assert.equal(data.stats.groups, 2);
      assert.ok(data.stats.openWaves >= 12);
      assert.ok(data.notifications.some((item) => item.kind === "request.new"));
      assert.ok(data.notifications.some((item) => item.kind === "booking.new"));
      // nothing is added twice
      assert.equal(await extendDemoSchedule(base()), false);
    });

    test("the sample people are never emailed, even where emails are sent", async () => {
      const sent: string[] = [];
      const designed: string[] = [];
      const ctx: Ctx = {
        ...base(),
        deliver: async (email) => {
          sent.push(email.to);
          designed.push(email.html ?? "");
          return { status: "sent" };
        },
      };
      const person = { first_name: "Someone", locale: "en" };
      await mailClient(sql, ctx, { ...person, email: SAMPLE_PEOPLE.anna }, "requestReceived");
      await mailClient(sql, ctx, { ...person, email: "outside@example.test" }, "requestReceived");
      await flushMail(ctx);
      assert.deepEqual(sent, ["outside@example.test"]);
      // what goes out is the designed email, with the plain text beside it
      assert.match(designed[0], /^<!doctype html>[\s\S]*We received your access request[\s\S]*Hello Someone,/);
      const status = async (to: string) =>
        (await sql.all<{ status: string }>(`select status from emails where to_addr = ? order by rowid desc limit 1`, [to]))[0]
          .status;
      assert.equal(await status(SAMPLE_PEOPLE.anna), "logged");
      assert.equal(await status("outside@example.test"), "sent");
      // the other tests expect nothing to have been sent
      await sql.run(`delete from emails where id in (select id from emails order by rowid desc limit 2)`);
    });

    test("anyone can read the schedule; only published waves that are not over", async () => {
      const { data } = await call<PublicWaves>(null, "GET /public/waves");
      assert.equal(data.today, todayIn(NOW));
      assert.ok(data.waves.length > 15);
      assert.ok(data.waves.every((wave) => wave.status === "published" && wave.fieldworkEnd >= data.today));
      assert.ok(data.waves.some((wave) => wave.phase === "field"));
    });

    test("the portal and the admin pages need the right account", async () => {
      await everyone();
      await fails("session", call(null, "GET /portal/overview"));
      await fails("session", call("made-up", "GET /admin/dashboard"));
      await fails("forbidden", call(anna, "GET /admin/dashboard"));
      await fails("forbidden", call(admin, "GET /portal/overview"));
      await fails("notFound", call(null, "GET /demo/nothing"));
    });

    test("a wrong password is refused, and repeated attempts are slowed down", async () => {
      await fails("credentials", call(null, "POST /auth/login", { email: "nobody@example.com", password: "x" }));
      // an invited account has no password yet: nothing logs it in
      for (let attempt = 0; attempt < 8; attempt++) {
        await fails("credentials", call(null, "POST /auth/login", { email: "luca.bianchi@heliomobility.it", password: "wrong" }));
      }
      await fails("rateLimited", call(null, "POST /auth/login", { email: "luca.bianchi@heliomobility.it", password: "wrong" }));
    });

    test("colleagues share a booking, and the base price is charged once", async () => {
      await everyone();
      marc = await signIn("marc.dubois@northwind-foods.de");
      const { data: overview } = await call<PortalOverview>(marc, "GET /portal/overview");
      assert.equal(overview.team.name, "Northwind Foods");
      assert.equal(overview.team.members.length, 2);
      const booked = overview.bookings.find((item) => item.wave.phase === "open");
      assert.ok(booked, "the team's open booking");
      // Anna booked with three questions (470.00 €), Marc added a fourth (95.00 €)
      assert.equal(booked.questions, 4);
      assert.equal(booked.mine, 1);
      assert.equal(booked.totalCents, 56_500);
      assert.equal(booked.by.name, "Anna Keller");

      const { data: wave } = await call<PortalWave>(marc, "GET /portal/wave", { id: booked.wave.id });
      assert.deepEqual(wave.booking?.questions.map((question) => question.priceCents), [47_000, 0, 0, 9_500]);
      assert.deepEqual(wave.booking?.questions.map((question) => question.by.name), [
        "Anna Keller",
        "Anna Keller",
        "Anna Keller",
        "Marc Dubois",
      ]);
      assert.equal(wave.activity[0].kind, "question.added");
      assert.equal(wave.activity.at(-1)?.kind, "booking.created");

      // a colleague cannot book the same wave again: there is one booking per team
      await fails(
        "alreadyBooked",
        call(marc, "POST /portal/book", {
          waveId: booked.wave.id,
          languageConfirmed: true,
          questions: [{ text: "Noch eine Frage?", answers: "", textEn: "" }],
        }),
      );

      // Marc adds another: 95.00 € more
      const { data: after } = await call<PortalWave>(marc, "POST /portal/questions/add", {
        waveId: booked.wave.id,
        languageConfirmed: true,
        text: "Welche Verpackungsgröße bevorzugen Sie?",
        answers: "250 g\n500 g\n750 g",
        textEn: "Which pack size do you prefer?",
      });
      assert.equal(after.booking?.totalCents, 66_000);
      const mine = after.booking?.questions.filter((question) => question.mine) ?? [];
      assert.equal(mine.length, 2);

      // people change their own questions only
      const annas = after.booking?.questions.find((question) => !question.mine);
      await fails("notYours", call(marc, "POST /portal/questions/update", { id: annas?.id, text: "Geändert?", answers: "", textEn: "" }));
      await fails("notYours", call(marc, "POST /portal/questions/delete", { id: annas?.id }));
      // and another company sees none of it
      await fails("notFound", call(sofia, "POST /portal/questions/delete", { id: annas?.id }));
      const { data: other } = await call<PortalWave>(sofia, "GET /portal/wave", { id: booked.wave.id });
      assert.equal(other.booking, null);

      // removing a question closes the gap and lowers the total
      const { data: removed } = await call<PortalWave>(marc, "POST /portal/questions/delete", { id: mine[0].id });
      assert.deepEqual(removed.booking?.questions.map((question) => question.position), [1, 2, 3, 4]);
      assert.equal(removed.booking?.totalCents, 56_500);

      // only the person who booked can cancel
      await fails("forbidden", call(marc, "POST /portal/booking/cancel", { waveId: booked.wave.id }));
    });

    test("a team's own wave stays on its calendar until the results are delivered", async () => {
      await everyone();
      const { data: now } = await call<PortalOverview>(anna, "GET /portal/overview");
      const inField = now.bookings.find((item) => item.wave.phase === "field")?.wave;
      assert.ok(inField, "the team's wave in field");
      const overviewOn = async (email: string, day: string) => {
        const at = new Date(`${day}T10:00:00Z`);
        const { session } = await call<Me>(null, "POST /auth/login", { email, password: DEMO_PASSWORD }, at);
        const { data } = await call<PortalOverview>(session?.secret ?? "", "GET /portal/overview", {}, at);
        return data.waves.map((wave) => wave.id);
      };
      // after fieldwork, before the results: the team that booked still sees it; others do not
      const between = addDays(inField.fieldworkEnd, 1);
      assert.ok(between < inField.deliveryDate);
      assert.ok((await overviewOn("marc.dubois@northwind-foods.de", between)).includes(inField.id));
      assert.ok(!(await overviewOn("sofia.rossi@heliomobility.it", between)).includes(inField.id));
      // on the results day it is still there; the day after, it is gone
      assert.ok((await overviewOn("marc.dubois@northwind-foods.de", inField.deliveryDate)).includes(inField.id));
      assert.ok(!(await overviewOn("marc.dubois@northwind-foods.de", addDays(inField.deliveryDate, 1))).includes(inField.id));
    });

    test("questions must be complete, confirmed, and sent before the deadline", async () => {
      await everyone();
      const { data } = await call<PortalOverview>(sofia, "GET /portal/overview");
      const free = data.waves.find(
        (wave) => wave.phase === "open" && wave.type === "free" && wave.includedQuestions === 5 && wave.maxQuestions === null,
      );
      const closed = data.waves.find((wave) => wave.phase !== "open");
      assert.ok(free && closed);
      const question = { text: "Which of these have you used?", answers: "A\nB", textEn: "" };

      await assert.rejects(
        call(sofia, "POST /portal/book", { waveId: free.id, questions: [{ text: "", answers: "", textEn: "" }] }),
        (error: Error & { fields?: Record<string, string> }) =>
          error.message === "invalid" &&
          error.fields?.["questions.0.text"] === "required" &&
          error.fields?.languageConfirmed === "confirm",
      );
      await fails("closed", call(sofia, "POST /portal/book", { waveId: closed.id, languageConfirmed: true, questions: [question] }));
      // a free wave: the first 5 questions cost nothing, the 6th the extra price
      const five = [question, question, question, question, question];
      const { data: booked } = await call<PortalWave>(sofia, "POST /portal/book", { waveId: free.id, languageConfirmed: true, questions: five });
      assert.equal(booked.booking?.totalCents, 0);
      const { data: sixth } = await call<PortalWave>(sofia, "POST /portal/questions/add", { waveId: free.id, languageConfirmed: true, ...question });
      assert.equal(sixth.booking?.totalCents, 9_500);
      // an admin can still cap the questions per team, on any wave
      await sql.run(`update waves set max_questions = 6 where id = ?`, [free.id]);
      await fails("maxQuestions", call(sofia, "POST /portal/questions/add", { waveId: free.id, languageConfirmed: true, ...question }));
      await sql.run(`update waves set max_questions = null where id = ?`, [free.id]);
      // the last question cannot be removed; the booking can be cancelled
      const ids = sixth.booking?.questions.map((item) => item.id) ?? [];
      for (const id of ids.slice(0, -1)) await call(sofia, "POST /portal/questions/delete", { id });
      await fails("lastQuestion", call(sofia, "POST /portal/questions/delete", { id: ids[ids.length - 1] }));
      // after the deadline nothing can be changed by the client
      const late = new Date(`${addDays(free.questionsDue, 1)}T08:00:00Z`);
      await fails("session", call(sofia, "POST /portal/questions/add", { waveId: free.id, languageConfirmed: true, ...question }, new Date("2031-01-01")));
      const lateSession = (await call<Me>(null, "POST /auth/login", { email: "anna.keller@northwind-foods.de", password: DEMO_PASSWORD }, late)).session?.secret ?? "";
      await fails("closed", call(lateSession, "POST /portal/book", { waveId: free.id, languageConfirmed: true, questions: [question] }, late));

      await everyone();
      const { data: cancelled } = await call<PortalWave>(sofia, "POST /portal/booking/cancel", { waveId: free.id });
      assert.equal(cancelled.booking, null);
      // the whole team is told (Sofia too, as a confirmation)
      assert.equal((await lastEmail("sofia.rossi@heliomobility.it")).kind, "teamCancelled");
      // and the wave can be booked again afterwards
      const { data: again } = await call<PortalWave>(sofia, "POST /portal/book", { waveId: free.id, languageConfirmed: true, questions: [question] });
      assert.equal(again.booking?.questions.length, 1);
    });

    test("registration is a request: an admin approves it into a client group", async () => {
      await everyone();
      const applicant = { firstName: "Jonas", lastName: "Weber", company: "Northwind Foods", email: "Jonas.Weber@northwind.demo", vat: "DE 811 907 980", locale: "de" };
      await assert.rejects(
        call(null, "POST /public/access-requests", { ...applicant, email: "not-an-email", vat: "x" }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.email === "email" && error.fields?.vat === "vat",
      );
      await call(null, "POST /public/access-requests", applicant);
      // sending the form twice does not make two requests
      await call(null, "POST /public/access-requests", { ...applicant, firstName: "Jonas-Peter" });

      // no account exists yet
      await fails("credentials", call(null, "POST /auth/login", { email: applicant.email, password: "anything-at-all" }));
      // the applicant is told in their language; the team is notified
      // (the applicant asked in German, so their emails are in German)
      const german = getDictionary("de").emails;
      assert.equal((await lastEmail("jonas.weber@northwind.demo")).subject, german.requestReceived.subject);
      assert.match((await lastEmail("alex.morgan@mainframe.eu")).subject, /^New access request: Jonas Weber/);

      const { data: list } = await call<AdminRequests>(admin, "GET /admin/requests");
      const request = list.requests.find((item) => item.email === "jonas.weber@northwind.demo");
      assert.ok(request);
      assert.equal(list.requests.filter((item) => item.email === request.email).length, 1);
      assert.equal(request.firstName, "Jonas-Peter");
      assert.equal(request.vat, "DE811907980");
      // same VAT number as an existing client: that group is suggested
      assert.equal(request.suggestions[0]?.group.name, "Northwind Foods");
      assert.equal(request.suggestions[0]?.reason, "vat");

      await call(admin, "POST /admin/requests/approve", { id: request.id, groupId: request.suggestions[0].group.id });
      await fails("notFound", call(admin, "POST /admin/requests/approve", { id: request.id, groupId: request.suggestions[0].group.id }));

      // asking again before activating brings a fresh activation link (not
      // "you can log in": there is no password yet), and no new request
      await call(null, "POST /public/access-requests", applicant);
      const { data: after } = await call<AdminRequests>(admin, "GET /admin/requests");
      assert.equal(
        after.requests.filter((item) => item.email === request.email && item.status === "pending").length,
        0,
      );

      // the account cannot be used until its owner chooses a password from the
      // link (the latest one: each new link replaces the one before)
      const invite = await lastEmail(request.email);
      assert.equal(invite.subject, german.invite.subject);
      const token = /password\/\?token=([\w-]+)/.exec(invite.body)?.[1] ?? "";
      assert.match(invite.body, /https:\/\/example\.test\/de\/password\/\?token=/);
      const { data: info } = await call<{ kind: string; email: string }>(null, "GET /auth/password/token", { token });
      assert.deepEqual(info, { kind: "invite", email: request.email, firstName: "Jonas-Peter" });
      await assert.rejects(
        call(null, "POST /auth/password/set", { token, password: "short" }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.password === "passwordShort",
      );
      const { data: activated, session } = await call<Me>(null, "POST /auth/password/set", { token, password: "a-long-password" });
      assert.equal(activated.user?.group?.name, "Northwind Foods");
      await fails("tokenInvalid", call(null, "POST /auth/password/set", { token, password: "another-password" }));

      // the new colleague sees the team's bookings straight away
      const { data: overview } = await call<PortalOverview>(session?.secret ?? "", "GET /portal/overview");
      assert.equal(overview.team.members.length, 3);
      assert.ok(overview.bookings.length >= 2);

      // an address that already has an account gets an email instead of a request
      await call(null, "POST /public/access-requests", applicant);
      assert.equal((await lastEmail(request.email)).subject, german.existingAccount.subject);
    });

    test("a new company gets its own group; a request can be declined", async () => {
      await everyone();
      const { data: list } = await call<AdminRequests>(admin, "GET /admin/requests");
      const elif = list.requests.find((item) => item.lastName === "Yılmaz");
      const tom = list.requests.find((item) => item.lastName === "Becker");
      assert.ok(elif && tom);
      assert.deepEqual(elif.suggestions, []);
      await call(admin, "POST /admin/requests/approve", { id: elif.id, groupName: "Bosphorus Retail", groupVat: "TR4930255801" });
      await call(admin, "POST /admin/requests/reject", { id: tom.id, note: "Please apply through your procurement team.", notify: true });
      const declined = await lastEmail(tom.email);
      assert.match(declined.body, /procurement team/);

      const { data: clients } = await call<AdminClients>(admin, "GET /admin/clients");
      assert.ok(clients.groups.some((group) => group.name === "Bosphorus Retail" && group.members === 1));
      assert.equal(clients.users.find((user) => user.email === elif.email)?.status, "invited");
      const { data: dashboard } = await call<AdminDashboard>(admin, "GET /admin/dashboard");
      assert.equal(dashboard.stats.pendingRequests, 0);
    });

    test("forgotten passwords: the same answer for everyone, a link for real accounts", async () => {
      marc = await signIn("marc.dubois@northwind-foods.de");
      await call(null, "POST /auth/password/forgot", { email: "nobody@example.com" });
      assert.equal(await lastEmail("nobody@example.com"), undefined);
      await call(null, "POST /auth/password/forgot", { email: "marc.dubois@northwind-foods.de" });
      const token = /token=([\w-]+)/.exec((await lastEmail("marc.dubois@northwind-foods.de")).body)?.[1] ?? "";
      await call(null, "POST /auth/password/set", { token, password: "marc-new-password" });
      // the old session and the old password stop working
      await fails("session", call(marc, "GET /portal/overview"));
      await fails("credentials", call(null, "POST /auth/login", { email: "marc.dubois@northwind-foods.de", password: DEMO_PASSWORD }));
      marc = await signIn("marc.dubois@northwind-foods.de", "marc-new-password");
      await fails("passwordWrong", call(marc, "POST /auth/password/change", { current: "nope", password: "yet-another-one" }));
      await call(marc, "POST /auth/password/change", { current: "marc-new-password", password: "yet-another-one" });
      await call(marc, "POST /auth/logout");
      await fails("session", call(marc, "GET /portal/overview"));
    });

    test("an admin runs the schedule and sees every booking", async () => {
      await everyone();
      const dates = { questionsDue: "2027-05-03", fieldworkStart: "2027-05-10", fieldworkEnd: "2027-05-19", deliveryDate: "2027-05-26" };
      const terms = { type: "standard", status: "draft", sampleSize: 1000, basePriceCents: 47_000, includedQuestions: 3, extraPriceCents: 9_500, maxQuestions: null, notes: "" };
      await assert.rejects(
        call(admin, "POST /admin/waves/create", { markets: ["de"], ...terms, ...dates, fieldworkStart: "2027-05-01" }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.fieldworkStart === "order",
      );
      const { data: created } = await call<{ ids: string[] }>(admin, "POST /admin/waves/create", { markets: ["de", "be", "xx"], ...terms, ...dates });
      assert.equal(created.ids.length, 2);

      // a draft is not public, and cannot be booked
      const visible = async () => (await call<PublicWaves>(null, "GET /public/waves")).data.waves.some((wave) => created.ids.includes(wave.id));
      assert.equal(await visible(), false);
      await fails("notFound", call(anna, "GET /portal/wave", { id: created.ids[0] }));
      await call(admin, "POST /admin/waves/update", { id: created.ids[1], ...terms, ...dates, status: "published", basePriceCents: 50_000 });
      assert.equal(await visible(), true);
      const { data: belgium } = await call<PortalWave>(anna, "GET /portal/wave", { id: created.ids[1] });
      assert.deepEqual(belgium.wave.languages, ["nl", "fr"]);

      // a booking keeps the price it was made at
      const question = { text: "Welke merken kent u?", answers: "", textEn: "" };
      await call(anna, "POST /portal/book", { waveId: created.ids[1], languageConfirmed: true, questions: [question] });
      await call(admin, "POST /admin/waves/update", { id: created.ids[1], ...terms, ...dates, status: "published", basePriceCents: 99_000 });
      const { data: detail } = await call<AdminWaveDetail>(admin, "GET /admin/wave", { id: created.ids[1] });
      assert.equal(detail.wave.basePriceCents, 99_000);
      assert.equal(detail.bookings[0].totalCents, 50_000);
      assert.equal(detail.bookings[0].group.name, "Northwind Foods");
      // a price change tells nobody; moved dates and a called-off wave tell the team
      const annaEmail = "anna.keller@northwind-foods.de";
      assert.notEqual((await lastEmail(annaEmail)).kind, "waveChanged");
      const moved = { ...dates, questionsDue: "2027-05-04" };
      const { data: update } = await call<{ emailed: number }>(admin, "POST /admin/waves/update", { id: created.ids[1], ...terms, ...moved, status: "published", basePriceCents: 99_000 });
      assert.ok(update.emailed >= 1);
      const newDates = await lastEmail(annaEmail);
      assert.equal(newDates.kind, "waveChanged");
      assert.match(newDates.body, /Questions due: 4 May 2027\nFieldwork: 10 May 2027 – 19 May 2027\nResults: 26 May 2027/);
      await call(admin, "POST /admin/waves/update", { id: created.ids[1], ...terms, ...moved, status: "cancelled", basePriceCents: 99_000 });
      assert.equal((await lastEmail(annaEmail)).kind, "waveCancelled");
      // published again, with the same dates: nobody is written to
      await call(admin, "POST /admin/waves/update", { id: created.ids[1], ...terms, ...moved, status: "published", basePriceCents: 99_000 });
      assert.equal((await lastEmail(annaEmail)).kind, "waveCancelled");

      // a booked wave cannot be deleted; an unbooked one can
      await fails("waveBooked", call(admin, "POST /admin/waves/delete", { id: created.ids[1] }));
      await call(admin, "POST /admin/waves/delete", { id: created.ids[0] });

      // an admin can correct a question after the client's deadline, and cancel
      const late = new Date("2027-05-05T09:00:00Z");
      const lateAdmin = (await call<Me>(null, "POST /auth/login", { email: "alex.morgan@mainframe.eu", password: DEMO_PASSWORD }, late)).session?.secret ?? "";
      await call(lateAdmin, "POST /admin/questions/update", { id: detail.bookings[0].questions[0].id, text: "Welke merken kent u, al is het maar van naam?", answers: "", textEn: "" }, late);
      const { data: all } = await call<AdminBookings>(lateAdmin, "GET /admin/bookings", {}, late);
      assert.ok(all.rows.some((row) => row.text.endsWith("van naam?") && row.priceCents === 50_000));
      await call(lateAdmin, "POST /admin/bookings/cancel", { id: detail.bookings[0].id, note: "The market closed early." }, late);
      const { data: afterCancel } = await call<AdminBookings>(lateAdmin, "GET /admin/bookings", {}, late);
      assert.equal(afterCancel.bookings.find((row) => row.id === detail.bookings[0].id)?.status, "cancelled");
      // the client's team is told, in each member's language, with the admin's message
      const told = await lastEmail("anna.keller@northwind-foods.de"); // Anna reads English
      assert.match(told.subject, /^Booking cancelled: \w+, \w+ \d{4}$/);
      assert.match(told.body, /The market closed early\./);
      assert.match(told.body, /\/portal\/\?view=wave&id=/);
    });

    test("each market has its own base price; new waves take it unless one is given", async () => {
      await everyone();
      const { data: current } = await call<Settings>(admin, "GET /admin/settings");
      // the client's cost sheet: Austria 530 €, Estonia 805 €; a market not listed costs the base price
      assert.equal(current.marketPrices.at, 53_000);
      assert.equal(current.marketPrices.ee, 80_500);
      assert.equal(current.marketPrices.us, undefined);
      await assert.rejects(
        call(admin, "POST /admin/settings", { ...current, marketPrices: { ...current.marketPrices, fr: "lots" } }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.["marketPrices.fr"] === "amount",
      );
      const saved = (await call<Settings>(admin, "POST /admin/settings", { ...current, marketPrices: { ...current.marketPrices, us: 61_000 } })).data;
      assert.equal(saved.marketPrices.us, 61_000);

      const dates = { questionsDue: "2027-06-07", fieldworkStart: "2027-06-14", fieldworkEnd: "2027-06-23", deliveryDate: "2027-06-30" };
      const terms = { type: "standard", status: "draft", sampleSize: 1000, includedQuestions: 3, extraPriceCents: 9_500, maxQuestions: null, notes: "", ...dates };
      const { data: created } = await call<{ ids: string[] }>(admin, "POST /admin/waves/create", {
        ...terms,
        markets: ["at", "ee", "us", "fr"],
        basePriceCents: "",
      });
      const base = async (id: string) =>
        (await sql.all<{ base_price_cents: number }>(`select base_price_cents from waves where id = ?`, [id]))[0].base_price_cents;
      assert.deepEqual(await Promise.all(created.ids.map(base)), [53_000, 80_500, 61_000, 47_000]);
      // a price typed in the form applies to every market chosen
      const { data: same } = await call<{ ids: string[] }>(admin, "POST /admin/waves/create", { ...terms, markets: ["at", "ee"], basePriceCents: 50_000 });
      assert.deepEqual(await Promise.all(same.ids.map(base)), [50_000, 50_000]);
      await call(admin, "POST /admin/settings", current);
    });

    test("meetings are booked on Ray's Cal.com page; an admin can switch to the own calendar", async () => {
      await everyone();
      const { data: slots } = await call<MeetingSlots>(null, "GET /public/meeting-slots");
      assert.equal(slots.link, "https://cal.com/raycho-garnenkov/30min");
      assert.deepEqual(slots.days, []);
      const { data: current } = await call<Settings>(admin, "GET /admin/settings");
      await assert.rejects(
        call(admin, "POST /admin/settings", { ...current, meetingLink: "cal.com/someone" }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.meetingLink === "link",
      );
      // without a booking page, the platform's own calendar is offered (the tests below use it)
      await call(admin, "POST /admin/settings", { ...current, meetingLink: "" });
      const { data: own } = await call<MeetingSlots>(null, "GET /public/meeting-slots");
      assert.equal(own.link, null);
      assert.ok(own.days.length > 0);
    });

    test("meetings booked on Cal.com appear in the admin's calendar, and follow changes there", async () => {
      await everyone();
      const booking = (uid: string, startTime: string, extra: object = {}) => ({
        triggerEvent: "BOOKING_CREATED",
        createdAt: "2026-12-13T10:00:00.000Z",
        payload: {
          uid,
          title: "20-30 minute meeting in English between Raycho Garnenkov and Ines Moreau",
          startTime,
          endTime: new Date(new Date(startTime).getTime() + 30 * 60_000).toISOString().replace(".000Z", "Z"),
          attendees: [{ name: "Ines Moreau", email: "Ines@Lumiere.example", timeZone: "Europe/Paris", language: { locale: "fr" } }],
          responses: { notes: { value: "Brand tracking in France" } },
          ...extra,
        },
      });
      const fromCal = (body: unknown) => meetings.fromCal(base(), body);
      const list = async () => (await call<{ meetings: AdminMeeting[]; calReceived: number }>(admin, "GET /admin/meetings")).data;

      assert.equal((await fromCal(booking("cal-1", "2026-12-17T09:00:00Z"))).action, "added");
      // sent twice, added once
      assert.equal((await fromCal(booking("cal-1", "2026-12-17T09:00:00Z"))).action, "known");
      const added = (await list()).meetings.find((meeting) => meeting.email === "ines@lumiere.example");
      assert.ok(added);
      assert.deepEqual(
        [added.source, added.status, added.startsAt, added.minutes, added.firstName, added.lastName, added.locale, added.topic],
        ["cal", "booked", "2026-12-17T09:00:00.000Z", 30, "Ines", "Moreau", "fr", "Brand tracking in France"],
      );
      assert.ok((await list()).calReceived >= 1);
      const { data: dashboard } = await call<AdminDashboard>(admin, "GET /admin/dashboard");
      assert.ok(dashboard.notifications.some((item) => item.kind === "meeting.new" && item.detail.name === "Ines Moreau"));
      // its time is taken in the platform's own calendar too
      const { data: current } = await call<Settings>(admin, "GET /admin/settings");
      await call(admin, "POST /admin/settings", { ...current, meetingLink: "" });
      const { data: own } = await call<MeetingSlots>(null, "GET /public/meeting-slots");
      assert.ok(!own.days.flatMap((day) => day.times).some((slot) => slot.startsAt === "2026-12-17T09:00:00.000Z"));
      await call(admin, "POST /admin/settings", current);

      // moved in Cal.com: a new uid, naming the booking it replaces
      const moved = booking("cal-2", "2026-12-18T13:30:00Z", { rescheduleUid: "cal-1" });
      assert.equal((await fromCal({ ...moved, triggerEvent: "BOOKING_RESCHEDULED" })).action, "moved");
      const after = (await list()).meetings.find((meeting) => meeting.id === added.id);
      assert.equal(after?.startsAt, "2026-12-18T13:30:00.000Z");
      // the team cannot cancel it here: that is done in Cal.com
      await fails("calBooking", call(admin, "POST /admin/meetings/update", { id: added.id, status: "cancelled" }));
      // cancelled in Cal.com
      assert.equal((await fromCal({ triggerEvent: "BOOKING_CANCELLED", payload: { uid: "cal-2" } })).action, "cancelled");
      assert.equal((await list()).meetings.find((meeting) => meeting.id === added.id)?.status, "cancelled");
      // other events, and bookings without a time, are not meetings
      assert.equal((await fromCal({ triggerEvent: "MEETING_ENDED", uid: "cal-2" })).action, "ignored");
      await fails("invalid", fromCal({ triggerEvent: "BOOKING_CREATED", payload: { uid: "cal-3" } }));
    });

    test("a meeting request reaches the team, and an admin marks it arranged", async () => {
      await everyone();
      const visitor = {
        firstName: "Jan",
        lastName: "Kowalski",
        company: "Wisła Foods",
        email: "jan@wisla.demo",
        format: "phone",
        phone: "",
        times: "Monday morning",
        topic: "Prices for Poland",
        locale: "pl",
      };
      // a phone call needs a phone number, written like one
      await assert.rejects(
        call(null, "POST /public/meeting-requests", visitor),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.phone === "required",
      );
      await assert.rejects(
        call(null, "POST /public/meeting-requests", { ...visitor, phone: "call me" }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.phone === "phone",
      );
      await call(null, "POST /public/meeting-requests", { ...visitor, phone: "+48 22 123 45 67" });

      // the visitor hears back in their language; the team is told
      assert.equal((await lastEmail("jan@wisla.demo")).subject, getDictionary("pl").emails.meetingReceived.subject);
      assert.match((await lastEmail("alex.morgan@mainframe.eu")).subject, /^Meeting request: Jan Kowalski, Wisła Foods/);

      const { data: dashboard } = await call<AdminDashboard>(admin, "GET /admin/dashboard");
      assert.equal(dashboard.stats.pendingMeetings, 1); // Jan's
      assert.ok(dashboard.notifications.some((item) => item.kind === "meeting.new" && item.detail.name === "Jan Kowalski"));

      await fails("forbidden", call(anna, "GET /admin/meetings"));
      const { data } = await call<{ meetings: AdminMeeting[] }>(admin, "GET /admin/meetings");
      const jan = data.meetings.find((meeting) => meeting.email === "jan@wisla.demo");
      assert.ok(jan);
      assert.equal(jan.format, "phone");
      assert.equal(jan.phone, "+48 22 123 45 67");
      assert.equal(jan.status, "pending");

      await call(admin, "POST /admin/meetings/update", { id: jan.id, status: "arranged" });
      const { data: after } = await call<AdminDashboard>(admin, "GET /admin/dashboard");
      assert.equal(after.stats.pendingMeetings, 0);
      // its notification no longer needs attention
      assert.ok(
        after.notifications.every((item) => item.kind !== "meeting.new" || item.detail.name !== "Jan Kowalski" || item.read),
      );
      const { data: list } = await call<{ meetings: AdminMeeting[] }>(admin, "GET /admin/meetings");
      assert.equal(list.meetings.find((meeting) => meeting.id === jan.id)?.handledBy, "Alex Morgan");
    });
    test("a meeting is booked in the calendar: one meeting per time", async () => {
      await everyone();
      const { data: slots } = await call<MeetingSlots>(null, "GET /public/meeting-slots");
      assert.equal(slots.timeZone, "Europe/Brussels");
      const free = slots.days.flatMap((day) => day.times);
      // 24 hours' notice from Sunday 13 December, 11:00 CET: Monday from 11:00
      assert.equal(slots.days[0].date, "2026-12-14");
      assert.deepEqual(slots.days[0].times.slice(0, 2).map((slot) => slot.time), ["11:00", "11:30"]);
      assert.equal(slots.days[0].times[0].startsAt, "2026-12-14T10:00:00.000Z");
      // weekdays only; after the lunch break, Monday from 13:00
      assert.ok(slots.days.every((day) => ![0, 6].includes(new Date(`${day.date}T12:00:00Z`).getUTCDay())));
      assert.equal(slots.days[0].times[2].startsAt, "2026-12-14T12:00:00.000Z");

      const visitor = {
        firstName: "Eva",
        lastName: "Lindqvist",
        company: "Nordic Snacks AB",
        email: "eva@nordic.demo",
        format: "video",
        phone: "",
        topic: "",
        locale: "de",
      };
      const { data: booked } = await call<{ status: string }>(null, "POST /public/meeting-requests", {
        ...visitor,
        startsAt: free[0].startsAt,
      });
      assert.equal(booked.status, "booked");
      // the confirmation is in the visitor's language, with the time
      const confirmation = await lastEmail("eva@nordic.demo");
      assert.match(confirmation.subject, /^Ihr Termin mit mainframe: Montag, 14\. Dezember 2026 um 11:00 MEZ$/);
      assert.match(confirmation.body, new RegExp(getDictionary("de").meeting.howVideo));
      assert.match((await lastEmail("alex.morgan@mainframe.eu")).subject, /^Meeting booked: Eva Lindqvist, Nordic Snacks AB, Monday, 14 December 2026 at 11:00 CET/);

      // the time is gone from the calendar, and cannot be booked twice
      const { data: after } = await call<MeetingSlots>(null, "GET /public/meeting-slots");
      assert.ok(!after.days.flatMap((day) => day.times).some((slot) => slot.startsAt === free[0].startsAt));
      await fails(
        "slotTaken",
        call(null, "POST /public/meeting-requests", { ...visitor, email: "someone@else.demo", startsAt: free[0].startsAt }),
      );
      // nor can a time that was never offered
      await fails(
        "slotTaken",
        call(null, "POST /public/meeting-requests", { ...visitor, startsAt: "2026-12-19T09:00:00.000Z" }),
      );
      // with neither a time nor words, there is nothing to arrange
      await assert.rejects(
        call(null, "POST /public/meeting-requests", visitor),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.startsAt === "required",
      );

      // an admin cancels it: the visitor is told, and the time is free again
      const { data: list } = await call<{ meetings: AdminMeeting[] }>(admin, "GET /admin/meetings");
      const eva = list.meetings.find((meeting) => meeting.email === "eva@nordic.demo");
      assert.ok(eva);
      assert.equal(eva.status, "booked");
      assert.equal(eva.startsAt, free[0].startsAt);
      assert.equal(eva.minutes, 30);
      await call(admin, "POST /admin/meetings/update", { id: eva.id, status: "cancelled", notify: true });
      assert.equal((await lastEmail("eva@nordic.demo")).subject, getDictionary("de").emails.meetingCancelled.subject);
      assert.match((await lastEmail("eva@nordic.demo")).body, /https:\/\/example\.test\/de\/meeting\//);
      const { data: freed } = await call<MeetingSlots>(null, "GET /public/meeting-slots");
      assert.ok(freed.days.flatMap((day) => day.times).some((slot) => slot.startsAt === free[0].startsAt));
    });

    test("an admin sets when meetings can be booked", async () => {
      await everyone();
      const { data: current } = await call<Settings>(admin, "GET /admin/settings");
      await assert.rejects(
        call(admin, "POST /admin/settings", { ...current, meetingHours: "nine to five" }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.meetingHours === "hours",
      );
      // Tuesdays only, 10:00-11:00, one-hour meetings, Christmas closed
      const { data: saved } = await call<Settings>(admin, "POST /admin/settings", {
        ...current,
        meetingDays: "2",
        meetingHours: "10:00 - 11:00",
        meetingMinutes: 60,
        meetingClosedDates: "2026-12-22",
      });
      assert.equal(saved.meetingHours, "10:00-11:00");
      const { data: slots } = await call<MeetingSlots>(null, "GET /public/meeting-slots");
      assert.equal(slots.minutes, 60);
      assert.deepEqual(slots.days.slice(0, 2).map((day) => day.date), ["2026-12-15", "2026-12-29"]);
      assert.deepEqual(slots.days[0].times.map((slot) => slot.time), ["10:00"]);
      // no days: no time can be booked online, and visitors write when suits them
      await call(admin, "POST /admin/settings", { ...current, meetingDays: "" });
      assert.deepEqual((await call<MeetingSlots>(null, "GET /public/meeting-slots")).data.days, []);
      await call(admin, "POST /admin/settings", current);
    });

    test("an admin manages accounts, and cannot lock themselves out", async () => {
      await everyone();
      const { data: clients } = await call<AdminClients>(admin, "GET /admin/clients");
      const sofiaUser = clients.users.find((user) => user.email === "sofia.rossi@heliomobility.it");
      const self = clients.users.find((user) => user.id === clients.me);
      assert.ok(sofiaUser && self);
      const same = { firstName: sofiaUser.firstName, lastName: sofiaUser.lastName, role: "client", groupId: sofiaUser.group?.id, locale: "it" };
      await call(admin, "POST /admin/users/update", { id: sofiaUser.id, ...same, disabled: true });
      await fails("session", call(sofia, "GET /portal/overview"));
      await call(admin, "POST /admin/users/update", { id: sofiaUser.id, ...same, disabled: false });
      await fails("ownAccount", call(admin, "POST /admin/users/update", { id: self.id, firstName: "A", lastName: "B", role: "admin", disabled: true }));
      await fails("emailTaken", call(admin, "POST /admin/users/create", { email: sofiaUser.email, ...same }));
      await fails("groupInUse", call(admin, "POST /admin/groups/delete", { id: sofiaUser.group?.id }));
      const { data: group } = await call<{ id: string }>(admin, "POST /admin/groups/create", { name: "Empty Co", vat: "", notes: "" });
      await call(admin, "POST /admin/groups/delete", { id: group.id });

      const { data: settings } = await call<Settings>(admin, "GET /admin/settings");
      const { data: saved } = await call<{ notifyEmails: string }>(admin, "POST /admin/settings", {
        ...settings,
        notifyEmails: "omnibus@mainframe.demo; ray@mainframe.demo",
      });
      assert.equal(saved.notifyEmails, "omnibus@mainframe.demo, ray@mainframe.demo");
      const { data: outbox } = await call<{ emails: AdminEmail[] }>(admin, "GET /admin/emails");
      assert.ok(outbox.emails.length > 10);
      assert.ok(outbox.emails.every((email) => email.status === "logged"));
      // the Emails page shows each email as it went out: the designed version is
      // kept, and fetched one at a time (the list stays light)
      assert.ok(outbox.emails.every((email) => email.designed && !("html" in email)));
      for (const email of outbox.emails.slice(0, 5)) {
        const { data: design } = await call<{ html: string }>(admin, "GET /admin/emails/design", { id: email.id });
        assert.ok(design.html.startsWith("<!doctype html>"));
        assert.ok(design.html.includes(email.subject.replace(/&/g, "&amp;").slice(0, 20)));
      }
      await fails("notFound", call(admin, "GET /admin/emails/design", { id: "nothing" }));
      // (disabling Sofia above ended her session: she logs in again)
      const client = await signIn("sofia.rossi@heliomobility.it");
      await fails("forbidden", call(client, "GET /admin/emails/design", { id: outbox.emails[0].id }));

      // an admin can clear emails from the list: only the ones chosen go
      const [first, second] = outbox.emails;
      await fails("forbidden", call(client, "POST /admin/emails/delete", { ids: [first.id] }));
      await fails("invalid", call(admin, "POST /admin/emails/delete", { ids: [] }));
      await fails("invalid", call(admin, "POST /admin/emails/delete", { ids: first.id }));
      await fails("invalid", call(admin, "POST /admin/emails/delete", { ids: Array.from({ length: 501 }, (_, i) => `x${i}`) }));
      const { data: gone } = await call<{ deleted: number }>(admin, "POST /admin/emails/delete", {
        ids: [first.id, second.id, first.id, "no-such-email"],
      });
      assert.equal(gone.deleted, 2);
      const { data: left } = await call<{ emails: AdminEmail[] }>(admin, "GET /admin/emails");
      assert.equal(left.emails.length, outbox.emails.length - 2);
      assert.ok(!left.emails.some((email) => email.id === first.id || email.id === second.id));
      await fails("notFound", call(admin, "GET /admin/emails/design", { id: first.id }));
      // and clear the whole list
      const { data: all } = await call<{ deleted: number }>(admin, "POST /admin/emails/delete", {
        ids: left.emails.map((email) => email.id),
      });
      assert.equal(all.deleted, left.emails.length);
      assert.equal((await call<{ emails: AdminEmail[] }>(admin, "GET /admin/emails")).data.emails.length, 0);
    });

    test("an admin can set a password directly: the account is ready, no email is sent", async () => {
      await everyone();
      const emails = async () => (await sql.all<{ count: number }>(`select count(*) as count from emails`))[0].count;
      const before = await emails();
      // too short, or the address itself, is refused as anywhere else
      await assert.rejects(
        call(admin, "POST /admin/users/create", { email: "new.admin@mainframe.demo", firstName: "New", lastName: "Admin", role: "admin", groupId: "", locale: "en", password: "short" }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.password === "passwordShort",
      );
      const { data: created } = await call<{ emailed: boolean }>(admin, "POST /admin/users/create", {
        email: "new.admin@mainframe.demo", firstName: "New", lastName: "Admin", role: "admin", groupId: "", locale: "en", password: "a-long-admin-password",
      });
      assert.equal(created.emailed, false);
      assert.equal(await emails(), before);
      const { data: me } = await call<Me>(null, "POST /auth/login", { email: "new.admin@mainframe.demo", password: "a-long-admin-password" });
      assert.equal(me.user?.role, "admin");
      // without a password, the activation link is emailed as before
      const { data: invited } = await call<{ emailed: boolean }>(admin, "POST /admin/users/create", {
        email: "invited.admin@mainframe.demo", firstName: "Invited", lastName: "Admin", role: "admin", groupId: "", locale: "en",
      });
      assert.equal(invited.emailed, true);
      assert.equal((await lastEmail("invited.admin@mainframe.demo")).kind, "invite");

      // a new password for an existing account: the old one stops working, so do the person's sessions and old links
      const { data: clients } = await call<AdminClients>(admin, "GET /admin/clients");
      const target = clients.users.find((user) => user.email === "invited.admin@mainframe.demo")!;
      const oldLink = /token=([\w-]+)/.exec((await lastEmail("invited.admin@mainframe.demo")).body)![1];
      await call(admin, "POST /admin/users/update", {
        id: target.id, firstName: "Invited", lastName: "Admin", role: "admin", groupId: "", locale: "en", password: "another-long-password",
      });
      await fails("tokenInvalid", call(null, "POST /auth/password/set", { token: oldLink, password: "whatever-password-1" }));
      const { data: now } = await call<Me>(null, "POST /auth/login", { email: "invited.admin@mainframe.demo", password: "another-long-password" });
      assert.equal(now.user?.role, "admin");
      const newAdmin = clients.users.find((user) => user.email === "new.admin@mainframe.demo")!;
      const session = await signIn("new.admin@mainframe.demo", "a-long-admin-password");
      await call(admin, "POST /admin/users/update", {
        id: newAdmin.id, firstName: "New", lastName: "Admin", role: "admin", groupId: "", locale: "en", password: "changed-long-password",
      });
      await fails("session", call(session, "GET /admin/dashboard"));
      await fails("credentials", call(null, "POST /auth/login", { email: "new.admin@mainframe.demo", password: "a-long-admin-password" }));
      // leaving it empty keeps the password
      await call(admin, "POST /admin/users/update", { id: newAdmin.id, firstName: "New", lastName: "Admin", role: "admin", groupId: "", locale: "en", password: "" });
      assert.equal((await call<Me>(null, "POST /auth/login", { email: "new.admin@mainframe.demo", password: "changed-long-password" })).data.user?.role, "admin");
    });

    // ---- deleting what testing leaves behind (these tests empty the database: they run last) ----
    /** Rows that point at a row that is gone: there must never be any. */
    const orphans = async () => {
      const checks: [string, string][] = [
        ["questions without their booking", `select count(*) as count from questions where booking_id not in (select id from bookings)`],
        ["activity without its booking", `select count(*) as count from activity where booking_id not in (select id from bookings)`],
        ["activity without its person", `select count(*) as count from activity where actor_id not in (select id from users)`],
        ["bookings without their group", `select count(*) as count from bookings where group_id not in (select id from client_groups)`],
        ["bookings without their wave", `select count(*) as count from bookings where wave_id not in (select id from waves)`],
        ["bookings without who made them", `select count(*) as count from bookings where created_by not in (select id from users)`],
        ["bookings cancelled by no one", `select count(*) as count from bookings where cancelled_by is not null and cancelled_by not in (select id from users)`],
        ["questions without who wrote them", `select count(*) as count from questions where created_by not in (select id from users)`],
        ["questions edited by no one", `select count(*) as count from questions where updated_by is not null and updated_by not in (select id from users)`],
        ["people in no group", `select count(*) as count from users where group_id is not null and group_id not in (select id from client_groups)`],
        ["sessions without a person", `select count(*) as count from sessions where user_id not in (select id from users)`],
        ["links without a person", `select count(*) as count from tokens where user_id not in (select id from users)`],
        ["requests linked to no one", `select count(*) as count from access_requests where (user_id is not null and user_id not in (select id from users)) or (decided_by is not null and decided_by not in (select id from users))`],
        ["meetings handled by no one", `select count(*) as count from meeting_requests where handled_by is not null and handled_by not in (select id from users)`],
      ];
      const found: string[] = [];
      for (const [name, query] of checks) {
        const [row] = await sql.all<{ count: number }>(query);
        if (row.count) found.push(`${name}: ${row.count}`);
      }
      return found;
    };

    test("an admin deletes a booking, an account, a request, a meeting and the notifications", async () => {
      await everyone();
      // a booking, with its questions; no one is emailed
      const { data: before } = await call<AdminBookings>(admin, "GET /admin/bookings");
      const helioBooking = before.bookings.find((item) => item.group.name === "Helio Mobility" && item.status === "active");
      assert.ok(helioBooking);
      const emailsBefore = (await sql.all<{ count: number }>(`select count(*) as count from emails`))[0].count;
      await fails("forbidden", call(sofia, "POST /admin/bookings/delete", { id: helioBooking.id }));
      await call(admin, "POST /admin/bookings/delete", { id: helioBooking.id });
      await fails("notFound", call(admin, "POST /admin/bookings/delete", { id: helioBooking.id }));
      const { data: after } = await call<AdminBookings>(admin, "GET /admin/bookings");
      assert.equal(after.bookings.length, before.bookings.length - 1);
      assert.equal((await sql.all<{ count: number }>(`select count(*) as count from emails`))[0].count, emailsBefore);
      assert.deepEqual(await orphans(), []);

      // an account: not one's own, not one that booked or wrote questions; one that did not, goes
      const { data: clients } = await call<AdminClients>(admin, "GET /admin/clients");
      const self = clients.users.find((user) => user.id === clients.me)!;
      const anna = clients.users.find((user) => user.email === "anna.keller@northwind-foods.de")!;
      const luca = clients.users.find((user) => user.email === "luca.bianchi@heliomobility.it")!; // invited, never booked
      await fails("ownAccount", call(admin, "POST /admin/users/delete", { id: self.id }));
      await fails("userInUse", call(admin, "POST /admin/users/delete", { id: anna.id }));
      await call(admin, "POST /admin/users/delete", { id: luca.id });
      await fails("notFound", call(admin, "POST /admin/users/delete", { id: luca.id }));
      // once every booking she made is deleted (cancelled ones too), Sofia can go, and her session with her
      const sofiaUser = clients.users.find((user) => user.email === "sofia.rossi@heliomobility.it")!;
      await fails("userInUse", call(admin, "POST /admin/users/delete", { id: sofiaUser.id }));
      for (const item of after.bookings.filter((booking) => booking.by.id === sofiaUser.id)) {
        await call(admin, "POST /admin/bookings/delete", { id: item.id });
      }
      await call(admin, "POST /admin/users/delete", { id: sofiaUser.id });
      await fails("session", call(sofia, "GET /portal/overview"));
      assert.deepEqual(await orphans(), []);

      // an access request, waiting or decided; its notification goes too, and no one is emailed
      await call(null, "POST /public/access-requests", {
        firstName: "Test", lastName: "Applicant", company: "Test GmbH", email: "test.applicant@example.test", vat: "DE123456789", locale: "de",
      });
      const { data: requests } = await call<AdminRequests>(admin, "GET /admin/requests");
      const waiting = requests.requests.find((item) => item.email === "test.applicant@example.test")!;
      const decided = requests.requests.find((item) => item.status !== "pending")!;
      assert.ok(waiting && decided);
      const sentBefore = (await sql.all<{ count: number }>(`select count(*) as count from emails`))[0].count;
      await call(admin, "POST /admin/requests/delete", { id: waiting.id });
      await call(admin, "POST /admin/requests/delete", { id: decided.id });
      await fails("notFound", call(admin, "POST /admin/requests/delete", { id: waiting.id }));
      const { data: fewer } = await call<AdminRequests>(admin, "GET /admin/requests");
      assert.equal(fewer.requests.length, requests.requests.length - 2);
      assert.equal((await sql.all<{ count: number }>(`select count(*) as count from emails`))[0].count, sentBefore);
      const { data: dashboard } = await call<AdminDashboard>(admin, "GET /admin/dashboard");
      assert.ok(!dashboard.notifications.some((item) => item.detail.requestId === waiting.id));

      // a meeting (the meetings tests above left some), with its notification
      const { data: meetingsBefore } = await call<{ meetings: AdminMeeting[] }>(admin, "GET /admin/meetings");
      const meeting = meetingsBefore.meetings[0];
      assert.ok(meeting);
      await call(admin, "POST /admin/meetings/delete", { id: meeting.id });
      await fails("notFound", call(admin, "POST /admin/meetings/delete", { id: meeting.id }));
      const { data: meetingsAfter } = await call<{ meetings: AdminMeeting[] }>(admin, "GET /admin/meetings");
      assert.equal(meetingsAfter.meetings.length, meetingsBefore.meetings.length - 1);
      const { data: board } = await call<AdminDashboard>(admin, "GET /admin/dashboard");
      assert.ok(!board.notifications.some((item) => item.detail.meetingId === meeting.id));

      // the dashboard's notifications, all at once
      const { data: cleared } = await call<{ deleted: number }>(admin, "POST /admin/notifications/clear");
      assert.ok(cleared.deleted > 0);
      assert.equal((await call<AdminDashboard>(admin, "GET /admin/dashboard")).data.notifications.length, 0);
      assert.deepEqual(await orphans(), []);
    });

    test("a client group goes with everything in it, only when asked", async () => {
      // (Sofia was deleted above: only the admin and Anna log in)
      admin = await signIn("alex.morgan@mainframe.eu");
      anna = await signIn("anna.keller@northwind-foods.de");
      const { data: clients } = await call<AdminClients>(admin, "GET /admin/clients");
      const northwind = clients.groups.find((group) => group.name === "Northwind Foods")!;
      assert.ok(northwind.members > 0 && northwind.bookings > 0);
      await fails("groupInUse", call(admin, "POST /admin/groups/delete", { id: northwind.id }));
      const { data: gone } = await call<{ bookings: number; people: number }>(admin, "POST /admin/groups/delete", {
        id: northwind.id,
        everything: true,
      });
      assert.equal(gone.people, northwind.members);
      const { data: after } = await call<AdminClients>(admin, "GET /admin/clients");
      assert.ok(!after.groups.some((group) => group.id === northwind.id));
      assert.ok(!after.users.some((user) => user.email === "anna.keller@northwind-foods.de"));
      await fails("session", call(anna, "GET /portal/overview"));
      const { data: bookings } = await call<AdminBookings>(admin, "GET /admin/bookings");
      assert.ok(!bookings.bookings.some((item) => item.group.id === northwind.id));
      assert.deepEqual(await orphans(), []);
      // the waves it had booked can now be deleted
      const { data: waves } = await call<{ waves: { id: string; bookings: number }[] }>(admin, "GET /admin/waves");
      const unbooked = waves.waves.find((wave) => wave.bookings === 0);
      if (unbooked) await call(admin, "POST /admin/waves/delete", { id: unbooked.id });
    });

    test("clear all data: everything but the admins and the settings, after typing DELETE", async () => {
      admin = await signIn("alex.morgan@mainframe.eu");
      const { data: settingsBefore } = await call<Settings>(admin, "GET /admin/settings");
      // something to clear: a new request, an approved account with a booking
      await call(null, "POST /public/access-requests", {
        firstName: "Test", lastName: "Person", company: "Test Co", email: "test.person@example.test", vat: "DE123456789", locale: "en",
      });
      const { data: counts } = await call<Record<string, number>>(admin, "GET /admin/data");
      assert.ok(counts.requests > 0 && counts.waves > 0);
      await fails("session", call(null, "POST /admin/data/clear", { confirm: "DELETE" }));
      await fails("session", call(null, "GET /admin/data"));
      await fails("invalid", call(admin, "POST /admin/data/clear", { confirm: "delete" }));
      await fails("invalid", call(admin, "POST /admin/data/clear", {}));

      // without the waves
      const { data: cleared } = await call<{ deleted: Record<string, number> }>(admin, "POST /admin/data/clear", { confirm: "DELETE" });
      assert.equal(cleared.deleted.requests, counts.requests);
      assert.equal(cleared.deleted.waves, 0);
      const { data: left } = await call<Record<string, number>>(admin, "GET /admin/data");
      assert.deepEqual(
        { ...left, waves: 0 },
        { clients: 0, groups: 0, bookings: 0, questions: 0, requests: 0, meetings: 0, notifications: 0, emails: 0, waves: 0 },
      );
      assert.equal(left.waves, counts.waves);
      // the admin is still logged in, the settings are kept
      const { data: me } = await call<Me>(admin, "GET /auth/me");
      assert.equal(me.user?.role, "admin");
      assert.deepEqual((await call<Settings>(admin, "GET /admin/settings")).data, settingsBefore);
      assert.deepEqual(await orphans(), []);

      // and with the waves
      const { data: all } = await call<{ deleted: Record<string, number> }>(admin, "POST /admin/data/clear", { confirm: "DELETE", waves: true });
      assert.equal(all.deleted.waves, counts.waves);
      assert.equal((await call<Record<string, number>>(admin, "GET /admin/data")).data.waves, 0);
      assert.equal((await call<PublicWaves>(null, "GET /public/waves")).data.waves.length, 0);

      // and the platform works on from empty: a request, approved, activated, booked
      await call(null, "POST /public/access-requests", {
        firstName: "Fresh", lastName: "Start", company: "New Co", email: "fresh.start@example.test", vat: "GB123456789", locale: "en",
      });
      const { data: fresh } = await call<AdminRequests>(admin, "GET /admin/requests");
      assert.equal(fresh.requests.length, 1);
      await call(admin, "POST /admin/requests/approve", { id: fresh.requests[0].id, groupName: "New Co", groupVat: "" });
      const { data: afterApprove } = await call<AdminClients>(admin, "GET /admin/clients");
      assert.equal(afterApprove.groups.length, 1);
      assert.deepEqual(await orphans(), []);
    });
  });
}
