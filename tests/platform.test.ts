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
import { weeklyDue } from "../src/platform/core/weekly";
import { digestSlot, notificationLine } from "../src/platform/core/teamDigest";
import { addWorkingDays } from "../src/platform/core/dates";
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
  TeamDigestStatus,
  WeeklyStatus,
} from "../src/platform/core/types";
import { SAMPLE_PEOPLE } from "../src/platform/demo/accounts";
import { sqlJs } from "../src/platform/demo/sqljs";
import { openLibsql } from "../src/platform/server/libsql";
import { money } from "../src/platform/format";
import { moreOpenWaves } from "../src/platform/openWaves";
import { nextOpenWaves, rowsBesideLead, UPCOMING_SHOWN } from "../src/platform/upcomingWaves";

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

describe("working days", () => {
  test("two working days after a request skip the weekend", () => {
    // 2026-12-14 is a Monday
    assert.equal(addWorkingDays("2026-12-14", 2), "2026-12-16");
    assert.equal(addWorkingDays("2026-12-17", 2), "2026-12-21"); // Thursday → Monday
    assert.equal(addWorkingDays("2026-12-18", 2), "2026-12-22"); // Friday → Tuesday
    assert.equal(addWorkingDays("2026-12-19", 2), "2026-12-22"); // Saturday → Tuesday
    assert.equal(addWorkingDays("2026-12-20", 2), "2026-12-22"); // Sunday → Tuesday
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
      months: "December 2026 – January 2027", waves: "January 2027\nGermany: Questions by 4 January 2027",
      requestLink: "https://example.test/y", request: "Spain, March 2027", status: "",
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
        const withLinks = template.body.filter((paragraph) => /\{(link|requestLink)\}/.test(paragraph));
        if (withLinks.length === 1) {
          assert.ok(buttons[name], `${where}: a button label`);
          assert.ok(html.includes(`${buttons[name].replace(/&/g, "&amp;")}&nbsp;&rarr;`), `${where}: the button`);
        }
        // several links (the weekly email): each button is labelled with the words before its link
        if (withLinks.length > 1) {
          assert.ok(!buttons[name], `${where}: no one label for every button`);
          for (const paragraph of withLinks) {
            const lead = paragraph.slice(0, paragraph.indexOf("{")).replace(/[\s:]+$/, "");
            assert.ok(lead.length > 0 && lead.length <= 32, `${where}: a short lead, "${lead}"`);
            assert.ok(html.includes(`${lead.replace(/&/g, "&amp;")}&nbsp;&rarr;`), `${where}: the button "${lead}"`);
          }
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

describe("the hero's card of waves open for booking", () => {
  const text = getDictionary("en").hero.openMore;
  const waves = (...markets: string[]) => markets.map((market) => ({ market }));
  const shown = waves("fr", "it", "ro");

  test("says how many more are open, in another country or in other countries", () => {
    assert.equal(moreOpenWaves(shown, [], text), "");
    assert.equal(moreOpenWaves(shown, waves("hu"), text), "+1 more in another country");
    assert.equal(moreOpenWaves(shown, waves("hu", "gb"), text), "+2 more in other countries");
    // two waves in one other country
    assert.equal(moreOpenWaves(shown, waves("hu", "hu"), text), "+2 more in another country");
    assert.equal(moreOpenWaves(shown, waves("hu", "gb", "de", "hu"), text), "+4 more in other countries");
  });

  test("does not call a later wave in a country it shows another country", () => {
    assert.equal(moreOpenWaves(shown, waves("fr"), text), "+1 more");
    assert.equal(moreOpenWaves(shown, waves("fr", "it"), text), "+2 more");
    // only the waves elsewhere are counted as being in other countries
    assert.equal(moreOpenWaves(shown, waves("fr", "hu"), text), "+1 more in another country");
    assert.equal(moreOpenWaves(shown, waves("hu", "fr", "gb"), text), "+2 more in other countries");
  });

  test("has its three forms, each with the number, in every language", () => {
    for (const locale of LOCALES) {
      const copy = getDictionary(locale).hero.openMore;
      const forms = [copy.country, copy.countries, copy.same];
      assert.equal(new Set(forms).size, 3, locale);
      for (const form of forms) {
        assert.equal(form.match(/\{\w+\}/g)?.join(), "{n}", `${locale}: ${form}`);
        assert.ok(fill(form, { n: "12" }).includes("+12"), `${locale}: ${form}`);
      }
    }
  });
});

describe("the homepage's list of upcoming waves", () => {
  const wave = (id: string, fieldworkStart: string, phase = "open") => ({ id, fieldworkStart, phase });
  const ids = (waves: { id: string }[]) => waves.map((entry) => entry.id).join(" ");

  test("is the first six waves open for booking, whatever their month", () => {
    // four in January and one in February: one list of five, not a list per month
    const few = [
      wave("fr", "2027-01-14"),
      wave("it", "2027-01-14"),
      wave("ro", "2027-01-14"),
      wave("hu", "2027-01-19"),
      wave("gb", "2027-02-04"),
    ];
    assert.equal(ids(nextOpenWaves(few)), "fr it ro hu gb");
    assert.equal(UPCOMING_SHOWN, 6);

    // a full month: its first six, and nothing of the months after it
    const january = ["at", "be", "bg", "cz", "de", "dk", "es", "fi"].map((id) => wave(id, "2027-01-11"));
    assert.equal(ids(nextOpenWaves([...january, wave("gb", "2027-02-04")])), "at be bg cz de dk");

    // a quiet month is followed by the next one's waves, up to six in all
    const across = [
      wave("fr", "2027-01-14"),
      wave("it", "2027-01-20"),
      ...["at", "be", "bg", "cz", "de"].map((id) => wave(id, "2027-02-08")),
      wave("pl", "2027-03-08"),
    ];
    assert.equal(ids(nextOpenWaves(across)), "fr it at be bg cz");
  });

  test("leaves out waves that can no longer be booked, and puts the soonest first", () => {
    const mixed = [
      wave("late", "2027-03-01"),
      wave("field", "2026-12-10", "field"),
      wave("closed", "2026-12-20", "closed"),
      wave("soon", "2027-01-05"),
      wave("same-day", "2027-01-05"),
    ];
    const before = ids(mixed);
    // (waves that start on the same day stay in the order the schedule gives them)
    assert.equal(ids(nextOpenWaves(mixed)), "soon same-day late");
    assert.equal(ids(mixed), before, "the schedule itself is left as it was");
    assert.deepEqual(nextOpenWaves([]), []);
    assert.equal(ids(nextOpenWaves(mixed, 1)), "soon");
  });

  test("knows how many rows the small cards and the two links take beside the large card", () => {
    // [links]  ·  [card, More] [Request]  ·  [card, card] [links]  ·  …
    assert.deepEqual([0, 1, 2, 3, 4, 5].map(rowsBesideLead), [1, 2, 2, 3, 3, 4]);
  });

  test("ends with a link that reads the same in any month, in every language", () => {
    for (const locale of LOCALES) {
      const copy = getDictionary(locale).waves;
      for (const text of [copy.more, copy.moreHint]) {
        assert.ok(text.trim().length > 3, locale);
        assert.equal(text.match(/\{\w+\}/g), null, `${locale}: ${text}`);
      }
      assert.notEqual(copy.more, copy.moreHint, locale);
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
    const rows = await sql.all<{ subject: string; html: string; bcc: string }>(`select subject, html, bcc from emails`);
    assert.deepEqual(rows, [{ subject: "Welcome", html: "", bcc: "" }]);
  });

  test("users gain the weekly email's opt-out, switched on", async () => {
    const sql = sqlJs(new (await initSqlJs()).Database());
    await sql.run(`create table users (
      id text primary key, email text not null unique, first_name text not null, last_name text not null,
      role text not null, status text not null, group_id text, password_hash text,
      locale text not null default 'en', created_at text not null, last_login_at text
    )`);
    await sql.run(
      `insert into users (id, email, first_name, last_name, role, status, created_at)
       values ('u', 'anna@example.test', 'Anna', 'K', 'client', 'active', '2026-12-01')`,
    );
    await migrate(sql);
    assert.deepEqual(await sql.all(`select weekly_email from users`), [{ weekly_email: 1 }]);
  });

  test("wave requests gain a start date, a price, an outcome and an answer; earlier ones keep their month", async () => {
    const sql = sqlJs(new (await initSqlJs()).Database());
    await sql.run(`create table wave_requests (
      id text primary key, group_id text not null, user_id text not null, market text not null,
      month text not null, note text not null default '', status text not null check (status in ('new', 'done')),
      created_at text not null, handled_at text, handled_by text
    )`);
    await sql.run(
      `insert into wave_requests (id, group_id, user_id, market, month, status, created_at)
       values ('r', 'g', 'u', 'es', '2027-03', 'done', '2026-12-17')`,
    );
    await migrate(sql);
    await migrate(sql);
    assert.deepEqual(
      await sql.all(`select month, start_date, base_price_cents, outcome, wave_id, answer from wave_requests`),
      [{ month: "2027-03", start_date: null, base_price_cents: null, outcome: "", wave_id: null, answer: "" }],
    );
  });

  test("a database from December 18 gains the answer column and keeps its requests", async () => {
    const sql = sqlJs(new (await initSqlJs()).Database());
    // the table as it was live on December 18-21, 2026
    await sql.run(`create table wave_requests (
      id text primary key, group_id text not null, user_id text not null, market text not null,
      month text not null, note text not null default '', status text not null check (status in ('new', 'done')),
      created_at text not null, handled_at text, handled_by text, start_date text, base_price_cents integer,
      included_questions integer, extra_price_cents integer, outcome text not null default '', wave_id text
    )`);
    await sql.run(
      `insert into wave_requests (id, group_id, user_id, market, month, status, created_at, start_date, base_price_cents, outcome)
       values ('r', 'g', 'u', 'es', '2027-01', 'done', '2026-12-18', '2027-01-21', 47000, 'declined')`,
    );
    await migrate(sql);
    assert.deepEqual(
      await sql.all(`select start_date, base_price_cents, outcome, answer from wave_requests`),
      [{ start_date: "2027-01-21", base_price_cents: 47000, outcome: "declined", answer: "" }],
    );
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
    // these tests check each email to the team as it is made: the team is
    // emailed straight away (the hourly email has a test of its own)
    await sql.run(`update settings set value = 'instant' where key = 'teamEmails'`);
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
      // the booking's own terms, for "still included in your price" on the homepage
      assert.equal(booked.includedQuestions, 3);
      assert.equal(booked.extraPriceCents, 9_500);
      // when Anna booked, Marc was told which wave and how many questions, and
      // the team's inbox got a blind copy
      const [told] = await sql.all<{ body: string; bcc: string }>(
        `select body, bcc from emails where to_addr = ? and kind = 'teamBooked' order by rowid desc limit 1`,
        ["marc.dubois@northwind-foods.de"],
      );
      assert.match(told.body, /Questions: 3\nTeam total: 470\.00 € excl\. VAT/);
      assert.equal(told.bcc, "omnibus@mainframemr.com");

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
          questions: [{ text: "Noch eine Frage?", answers: "", instructions: "Offene Frage." }],
        }),
      );

      // Marc adds another: 95.00 € more
      const { data: after } = await call<PortalWave>(marc, "POST /portal/questions/add", {
        waveId: booked.wave.id,
        languageConfirmed: true,
        text: "Welche Verpackungsgröße bevorzugen Sie?",
        answers: "250 g\n500 g\n750 g",
        instructions: "Single choice.",
      });
      assert.equal(after.booking?.totalCents, 66_000);
      const mine = after.booking?.questions.filter((question) => question.mine) ?? [];
      assert.equal(mine.length, 2);

      // people change their own questions only
      const annas = after.booking?.questions.find((question) => !question.mine);
      await fails("notYours", call(marc, "POST /portal/questions/update", { id: annas?.id, text: "Geändert?", answers: "", instructions: "Single choice." }));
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
      const question = { text: "Which of these have you used?", answers: "A\nB", instructions: "Multiple choice." };

      await assert.rejects(
        call(sofia, "POST /portal/book", { waveId: free.id, questions: [{ text: "", answers: "", instructions: "" }] }),
        (error: Error & { fields?: Record<string, string> }) =>
          error.message === "invalid" &&
          error.fields?.["questions.0.text"] === "required" &&
          // the question's type and instructions are needed to set it up
          error.fields?.["questions.0.instructions"] === "required" &&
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
      const question = { text: "Welke merken kent u?", answers: "", instructions: "Open question." };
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
      await call(lateAdmin, "POST /admin/questions/update", { id: detail.bookings[0].questions[0].id, text: "Welke merken kent u, al is het maar van naam?", answers: "", instructions: "" }, late);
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
      assert.match(confirmation.subject, /^Ihr Termin mit Main Frame: Montag, 14\. Dezember 2026 um 11:00 MEZ$/);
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

    test("emails to clients are copied to the team's inbox, except those with a sign-in link", async () => {
      await everyone();
      const { data: settings } = await call<Settings>(admin, "GET /admin/settings");
      assert.equal(settings.bccEmail, "omnibus@mainframemr.com");
      const person = { first_name: "Someone", locale: "en", email: "copy.test@example.test" };
      const sent: { to: string; bcc?: string }[] = [];
      const ctx: Ctx = {
        ...base(),
        deliver: async (email) => {
          sent.push({ to: email.to, bcc: email.bcc });
          return { status: "sent" };
        },
      };
      await mailClient(sql, ctx, person, "requestReceived", { company: "Example" });
      await mailClient(sql, ctx, person, "reset", { link: "https://example.test/reset" });
      await mailClient(sql, ctx, person, "invite", { link: "https://example.test/invite", days: "7" });
      await flushMail(ctx);
      assert.deepEqual(sent, [
        { to: person.email, bcc: "omnibus@mainframemr.com" },
        { to: person.email, bcc: undefined },
        { to: person.email, bcc: undefined },
      ]);
      // the Emails page shows the copy
      const { data } = await call<{ emails: AdminEmail[] }>(admin, "GET /admin/emails");
      assert.deepEqual(
        data.emails.filter((email) => email.to === person.email).map((email) => [email.kind, email.bcc]),
        [["invite", ""], ["reset", ""], ["requestReceived", "omnibus@mainframemr.com"]],
      );
      // the address is a setting: a wrong one is refused, an empty one means no copies
      await fails("invalid", call(admin, "POST /admin/settings", { ...settings, bccEmail: "not an address" }));
      await call(admin, "POST /admin/settings", { ...settings, bccEmail: "" });
      await mailClient(sql, base(), person, "requestReceived", { company: "Example" });
      assert.equal((await sql.all<{ bcc: string }>(`select bcc from emails order by rowid desc limit 1`))[0].bcc, "");
      await call(admin, "POST /admin/settings", settings);
      // a settings page loaded before these settings existed leaves them as they are
      const { bccEmail, weeklyEmail, ...older } = settings;
      const { data: kept } = await call<Settings>(admin, "POST /admin/settings", older);
      assert.deepEqual([kept.bccEmail, kept.weeklyEmail], [bccEmail, weeklyEmail]);
      await sql.run(`delete from emails where to_addr = ?`, [person.email]);
    });

    test("many emails at once go in batches, where the email service can", async () => {
      const batches: number[] = [];
      const ctx: Ctx = {
        ...base(),
        deliver: async () => ({ status: "failed", error: "one by one was used" }),
        deliverBatch: async (emails) => {
          batches.push(emails.length);
          return emails.map(() => ({ status: "sent" as const }));
        },
      };
      const people = Array.from({ length: 4 }, (_, index) => ({
        first_name: "Someone",
        locale: "en",
        email: `batch.${index}@example.test`,
      }));
      for (const person of people) await mailClient(sql, ctx, person, "requestReceived", { company: "Example" });
      await flushMail(ctx);
      assert.deepEqual(batches, [4]);
      const rows = await sql.all<{ status: string }>(`select status from emails where to_addr like 'batch.%'`);
      assert.deepEqual(rows.map((row) => row.status), ["sent", "sent", "sent", "sent"]);
      await sql.run(`delete from emails where to_addr like 'batch.%'`);
    });

    test("a client requests a wave from a start date, at the standard price; it waits for approval", async () => {
      await everyone();
      const { data: overview } = await call<PortalOverview>(anna, "GET /portal/overview");
      assert.deepEqual(overview.waveRequests, []);
      // NOW is Sunday 13 December 2026: two working days later is Tuesday 15 December
      const terms = overview.requestTerms;
      assert.deepEqual([terms.earliest, terms.latest], ["2026-12-15", "2027-12-31"]);
      assert.deepEqual(
        [terms.basePriceCents, terms.marketPrices.ee, terms.includedQuestions, terms.extraPriceCents],
        [47_000, 80_500, 3, 9_500],
      );

      // the market must be one of the list, or "other" with its name in the note;
      // the start a real day, two working days away at the soonest
      type Failure = Error & { fields?: Record<string, string> };
      await assert.rejects(
        call(anna, "POST /portal/wave-requests", { market: "xx", startDate: "2027-02-30" }),
        (error: Failure) => error.message === "invalid" && error.fields?.market === "option" && error.fields?.startDate === "date",
      );
      await assert.rejects(call(anna, "POST /portal/wave-requests", { market: "pt" }), (error: Failure) => error.fields?.startDate === "required");
      await assert.rejects(
        call(anna, "POST /portal/wave-requests", { market: "pt", startDate: "2026-12-14" }),
        (error: Failure) => error.fields?.startDate === "tooEarly",
      );
      await assert.rejects(
        call(anna, "POST /portal/wave-requests", { market: "pt", startDate: "2028-01-01" }),
        (error: Failure) => error.fields?.startDate === "tooLate",
      );
      await assert.rejects(
        call(anna, "POST /portal/wave-requests", { market: "other", startDate: "2027-02-01", note: "" }),
        (error: Failure) => error.fields?.note === "required",
      );
      await fails("forbidden", call(admin, "POST /portal/wave-requests", { market: "pt", startDate: "2027-02-01" }));

      const { data } = await call<{ waveRequests: PortalOverview["waveRequests"] }>(anna, "POST /portal/wave-requests", {
        market: "ee",
        startDate: "2026-12-15",
        note: "About 4 questions.",
      });
      assert.equal(data.waveRequests.length, 1);
      const [mine] = data.waveRequests;
      assert.deepEqual(
        [mine.market, mine.startDate, mine.month, mine.status, mine.outcome, mine.wave, mine.by.name],
        ["ee", "2026-12-15", "2026-12", "new", null, null, "Anna Keller"],
      );
      // the price it was shown: Estonia's own base price
      assert.deepEqual(mine.quote, { basePriceCents: 80_500, includedQuestions: 3, extraPriceCents: 9_500 });
      // her colleague sees it; another company does not
      // (Marc chose a new password in an earlier test)
      marc = await signIn("marc.dubois@northwind-foods.de", "yet-another-one");
      assert.equal((await call<PortalOverview>(marc, "GET /portal/overview")).data.waveRequests.length, 1);
      assert.equal((await call<PortalOverview>(sofia, "GET /portal/overview")).data.waveRequests.length, 0);

      // the team is told: on the dashboard, and by email (here, straight away)
      const { data: dashboard } = await call<AdminDashboard>(admin, "GET /admin/dashboard");
      assert.equal(dashboard.stats.pendingWaveRequests, 1);
      assert.ok(dashboard.notifications.some((item) => item.kind === "waveRequest.new" && item.detail.startDate === "2026-12-15"));
      const team = await sql.all<{ subject: string; body: string }>(`select subject, body from emails where kind = 'team.waveRequest'`);
      assert.equal(team[0].subject, "Wave requested: Northwind Foods would like Estonia, from 15 December 2026");
      assert.match(team[0].body, /Price shown: 805\.00 € for the first 3 questions, 95\.00 € for each additional question/);

      // an admin declines it (and can open it again), or deletes it
      const { data: requests } = await call<AdminRequests>(admin, "GET /admin/requests");
      const request = requests.waveRequests[0];
      assert.deepEqual([request.group.name, request.email, request.note], ["Northwind Foods", "anna.keller@northwind-foods.de", "About 4 questions."]);
      // (the form for creating its wave needs the settings and today)
      assert.equal(requests.today, overview.today);
      assert.equal(requests.defaults.basePriceCents, 47_000);
      await fails("forbidden", call(anna, "POST /admin/wave-requests/done", { id: request.id, outcome: "declined" }));
      const notice = () =>
        sql.all<{ read_at: string | null }>(`select read_at from notifications where kind = 'waveRequest.new' and detail like ?`, [
          `%"requestId":"${request.id}"%`,
        ]);
      assert.equal((await notice())[0].read_at, null);
      await call(admin, "POST /admin/wave-requests/done", { id: request.id, outcome: "declined" });
      const answered = (await call<PortalOverview>(anna, "GET /portal/overview")).data.waveRequests[0];
      assert.deepEqual([answered.status, answered.outcome], ["done", "declined"]);
      // answered, its notification is read (and left out of the team's hourly email)
      assert.notEqual((await notice())[0].read_at, null);
      assert.equal((await call<AdminDashboard>(admin, "GET /admin/dashboard")).data.stats.pendingWaveRequests, 0);
      await call(admin, "POST /admin/wave-requests/done", { id: request.id, done: false });
      const reopened = (await call<AdminRequests>(admin, "GET /admin/requests")).data.waveRequests[0];
      assert.deepEqual([reopened.status, reopened.outcome, reopened.handledBy], ["new", null, null]);
      // without email: true, the client is not emailed
      assert.equal((await sql.all(`select id from emails where kind = 'waveRequestDone'`)).length, 0);
      await call(admin, "POST /admin/wave-requests/delete", { id: request.id });
      await fails("notFound", call(admin, "POST /admin/wave-requests/delete", { id: request.id }));
      assert.deepEqual(await notice(), []);

      // a page loaded before start dates sends a month: it starts on its first day
      const { data: old } = await call<{ waveRequests: PortalOverview["waveRequests"] }>(anna, "POST /portal/wave-requests", {
        market: "pt",
        month: "2027-03",
      });
      assert.equal(old.waveRequests[0].startDate, "2027-03-01");
      await call(admin, "POST /admin/wave-requests/delete", { id: old.waveRequests[0].id });

      // another market, named in the note; it stays for the tests that delete everything
      await call(anna, "POST /portal/wave-requests", { market: "other", startDate: "2027-03-01", note: "Egypt" });
    });

    test("approving a wave request (with a new wave, or the one open) or declining it can email the client", async () => {
      await everyone();
      const { data: overview } = await call<PortalOverview>(anna, "GET /portal/overview");
      const [open] = await sql.all<{ id: string; market: string; fieldwork_start: string }>(
        `select id, market, fieldwork_start from waves where status = 'published' and questions_due >= ?
          order by fieldwork_start limit 1`,
        [overview.today],
      );
      assert.ok(open, "the sample data has a wave open for booking");
      const soonest = overview.requestTerms.earliest;
      const ask = (market: string, startDate: string) => call(anna, "POST /portal/wave-requests", { market, startDate });
      await ask(open.market, open.fieldwork_start < soonest ? soonest : open.fieldwork_start);
      await ask("ca", "2027-02-01");
      // Japan has no wave in the sample schedule's months
      assert.equal((await sql.all(`select id from waves where market = 'jp'`)).length, 0);
      await ask("jp", "2027-01-11");
      const { data } = await call<AdminRequests>(admin, "GET /admin/requests");
      const waiting = data.waveRequests.filter((request) => request.status === "new");
      const withWave = waiting.find((request) => request.market === open.market)!;
      const canada = waiting.find((request) => request.market === "ca")!;
      const japan = waiting.find((request) => request.market === "jp")!;
      // the admin sees which requests an open wave answers
      assert.deepEqual(withWave.openWave, { id: open.id, fieldworkStart: open.fieldwork_start });
      assert.equal(canada.openWave, null);

      // approved with a wave already open: only where there is one
      await fails("noOpenWave", call(admin, "POST /admin/wave-requests/done", { id: canada.id, outcome: "approved" }));
      await call(admin, "POST /admin/wave-requests/done", { id: withWave.id, outcome: "approved", email: true });
      // a second click does not email the client again
      await call(admin, "POST /admin/wave-requests/done", { id: withWave.id, outcome: "approved", email: true });

      // declined: the email is the team's answer, so it needs a message
      await assert.rejects(
        call(admin, "POST /admin/wave-requests/done", { id: canada.id, outcome: "declined", email: true, note: " " }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.note === "required",
      );
      assert.equal(
        (await sql.all<{ status: string }>(`select status from wave_requests where id = ?`, [canada.id]))[0].status,
        "new",
      );
      await call(admin, "POST /admin/wave-requests/done", {
        id: canada.id,
        outcome: "declined",
        email: true,
        note: "We plan a wave in Canada for May.",
      });

      // approved by creating its wave: the admin sets the dates, the wave is published
      const wave = {
        type: "standard",
        status: "draft",
        questionsDue: "2027-01-04",
        fieldworkStart: "2027-01-11",
        fieldworkEnd: "2027-01-20",
        deliveryDate: "2027-01-27",
        sampleSize: 1000,
        basePriceCents: japan.quote?.basePriceCents,
        includedQuestions: 3,
        extraPriceCents: 9_500,
        maxQuestions: null,
        notes: "",
      };
      await fails("forbidden", call(anna, "POST /admin/wave-requests/approve", { requestId: japan.id, ...wave }));
      await assert.rejects(
        call(admin, "POST /admin/wave-requests/approve", { requestId: japan.id, ...wave, fieldworkStart: "2027-01-03" }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.fieldworkStart === "order",
      );
      const { data: created } = await call<{ ids: string[] }>(admin, "POST /admin/wave-requests/approve", {
        requestId: japan.id,
        ...wave,
        email: true,
        note: "See you in January.",
      });
      const [japanWave] = await sql.all<{ id: string; market: string; status: string; base_price_cents: number }>(
        `select id, market, status, base_price_cents from waves where market = 'jp'`,
      );
      assert.deepEqual(japanWave, { id: created.ids[0], market: "jp", status: "published", base_price_cents: 47_000 });
      // approved once: a second try creates no second wave
      await fails("handled", call(admin, "POST /admin/wave-requests/approve", { requestId: japan.id, ...wave }));
      assert.equal((await sql.all(`select id from waves where market = 'jp'`)).length, 1);

      const mails = await sql.all<{ to_addr: string; subject: string; body: string; bcc: string }>(
        `select to_addr, subject, body, bcc from emails where kind = 'waveRequestDone' order by rowid`,
      );
      assert.equal(mails.length, 3);
      assert.ok(mails.every((mail) => mail.to_addr === "anna.keller@northwind-foods.de"));
      assert.ok(mails.every((mail) => mail.bcc === "omnibus@mainframemr.com"));
      const [booked, declined, scheduled] = mails;
      assert.match(booked.body, /Good news: a wave in \S.* is open for booking, with fieldwork in /);
      assert.ok(booked.body.includes(`portal/?view=wave&id=${open.id}`), booked.body);
      assert.doesNotMatch(booked.body, /\{\w+\}/);
      assert.equal(declined.subject, "Your wave request: Canada, from 1 February 2027");
      assert.match(declined.body, /We plan a wave in Canada for May\./);
      assert.match(declined.body, /Book a wave: \S+portal\/\?view=waves\n/);
      assert.doesNotMatch(declined.body, /Good news/);
      assert.equal(scheduled.subject, "Your wave request: Japan, from 11 January 2027");
      assert.match(scheduled.body, /Good news: a wave in Japan is open for booking, with fieldwork in January 2027\./);
      assert.match(scheduled.body, /See you in January\./);
      assert.ok(scheduled.body.includes(`portal/?view=wave&id=${created.ids[0]}`), scheduled.body);

      // the client's dashboard: where each stands, and the wave to book once approved
      const mine = (await call<PortalOverview>(anna, "GET /portal/overview")).data.waveRequests;
      const find = (id: string) => mine.find((request) => request.id === id)!;
      assert.deepEqual([find(withWave.id).outcome, find(withWave.id).wave?.id], ["approved", open.id]);
      assert.deepEqual([find(canada.id).outcome, find(canada.id).wave], ["declined", null]);
      assert.deepEqual(find(japan.id).wave, { id: created.ids[0], fieldworkStart: "2027-01-11" });
      assert.deepEqual(find(japan.id).quote, { basePriceCents: 47_000, includedQuestions: 3, extraPriceCents: 9_500 });
      // …and the team's message, as the email had it (December 21)
      assert.deepEqual(
        [find(withWave.id).answer, find(canada.id).answer, find(japan.id).answer],
        ["", "We plan a wave in Canada for May.", "See you in January."],
      );
      const adminView = (await call<AdminRequests>(admin, "GET /admin/requests")).data.waveRequests;
      assert.equal(adminView.find((request) => request.id === canada.id)?.answer, "We plan a wave in Canada for May.");
      // reopened, the answer goes with the outcome
      await call(admin, "POST /admin/wave-requests/done", { id: canada.id, done: false });
      const again = (await call<PortalOverview>(anna, "GET /portal/overview")).data.waveRequests.find((request) => request.id === canada.id)!;
      assert.deepEqual([again.status, again.outcome, again.answer], ["new", null, ""]);
      await call(admin, "POST /admin/wave-requests/done", { id: canada.id, outcome: "declined" });
    });

    test("the client who asked can withdraw a request while it waits; the team sees it withdrawn", async () => {
      await everyone();
      type Requests = { waveRequests: PortalOverview["waveRequests"] };
      const ask = async (market: string) =>
        (await call<Requests>(anna, "POST /portal/wave-requests", { market, startDate: "2027-04-01" })).data.waveRequests.find(
          (request) => request.market === market && request.status === "new",
        )!;
      const mexico = await ask("mx");
      const notices = () =>
        sql.all<{ kind: string; read_at: string | null; detail: string }>(
          `select kind, read_at, detail from notifications where kind like 'waveRequest.%' and detail like ? order by rowid`,
          [`%"requestId":"${mexico.id}"%`],
        );
      assert.deepEqual((await notices()).map((item) => item.kind), ["waveRequest.new"]);

      // only she can: her colleague sees it but cannot; another company does not see it; nor can an admin here
      const marcNow = await signIn("marc.dubois@northwind-foods.de", "yet-another-one");
      assert.ok((await call<PortalOverview>(marcNow, "GET /portal/overview")).data.waveRequests.some((request) => request.id === mexico.id));
      await fails("forbidden", call(marcNow, "POST /portal/wave-requests/withdraw", { id: mexico.id }));
      await fails("notFound", call(sofia, "POST /portal/wave-requests/withdraw", { id: mexico.id }));
      await fails("forbidden", call(admin, "POST /portal/wave-requests/withdraw", { id: mexico.id }));
      await fails("notFound", call(anna, "POST /portal/wave-requests/withdraw", { id: "nothing" }));

      const { data } = await call<Requests>(anna, "POST /portal/wave-requests/withdraw", { id: mexico.id });
      const withdrawn = data.waveRequests.find((request) => request.id === mexico.id)!;
      assert.deepEqual([withdrawn.status, withdrawn.outcome, withdrawn.answer], ["done", "withdrawn", ""]);
      // a second click: nothing more to withdraw
      await fails("handled", call(anna, "POST /portal/wave-requests/withdraw", { id: mexico.id }));

      // the team: the request's notification is read, a new one says it was withdrawn (in the hourly email too)
      const [asked, gone] = await notices();
      assert.deepEqual([asked.kind, asked.read_at !== null, gone.kind, gone.read_at], ["waveRequest.new", true, "waveRequest.withdrawn", null]);
      assert.equal(
        notificationLine("waveRequest.withdrawn", JSON.parse(gone.detail)),
        "Wave request withdrawn: Anna Keller (Northwind Foods) no longer needs the wave in Mexico, from 1 April 2027",
      );
      // (in these tests the team is emailed straight away)
      const told = await sql.all<{ subject: string; body: string }>(
        `select subject, body from emails where kind = 'team.waveRequestWithdrawn' order by rowid desc limit 1`,
      );
      assert.equal(told[0]?.subject, "Wave request withdrawn: Northwind Foods, Mexico, from 1 April 2027");
      assert.match(told[0].body, /Anna Keller \(Northwind Foods, anna\.keller@northwind-foods\.de\) withdrew their request/);
      const { data: requests } = await call<AdminRequests>(admin, "GET /admin/requests");
      const listed = requests.waveRequests.find((request) => request.id === mexico.id)!;
      assert.deepEqual([listed.status, listed.outcome, listed.handledBy], ["done", "withdrawn", "Anna Keller"]);
      assert.equal((await call<AdminDashboard>(admin, "GET /admin/dashboard")).data.notifications[0].kind, "waveRequest.withdrawn");

      // she no longer wants it: it is not reopened, approved or answered
      await call(admin, "POST /admin/wave-requests/done", { id: mexico.id, done: false });
      await call(admin, "POST /admin/wave-requests/done", { id: mexico.id, outcome: "declined", email: true, note: "No." });
      const wave = {
        type: "standard",
        questionsDue: "2027-03-22",
        fieldworkStart: "2027-04-01",
        fieldworkEnd: "2027-04-10",
        deliveryDate: "2027-04-17",
        sampleSize: 1000,
        basePriceCents: 47_000,
        includedQuestions: 3,
        extraPriceCents: 9_500,
        maxQuestions: null,
        notes: "",
      };
      await fails("handled", call(admin, "POST /admin/wave-requests/approve", { requestId: mexico.id, ...wave }));
      const still = (await call<PortalOverview>(anna, "GET /portal/overview")).data.waveRequests.find((request) => request.id === mexico.id)!;
      assert.deepEqual([still.status, still.outcome, still.answer], ["done", "withdrawn", ""]);
      assert.equal((await sql.all(`select id from emails where kind = 'waveRequestDone' and body like '%Mexico%'`)).length, 0);

      // once the team has answered, it is no longer hers to withdraw
      const peru = await ask("pe");
      await call(admin, "POST /admin/wave-requests/done", { id: peru.id, outcome: "declined" });
      await fails("handled", call(anna, "POST /portal/wave-requests/withdraw", { id: peru.id }));

      // deleting a withdrawn request deletes both its notifications
      await call(admin, "POST /admin/wave-requests/delete", { id: mexico.id });
      assert.deepEqual(await notices(), []);
    });

    test("the weekly email: Mondays at 10:00 in Brussels, once, to clients who have not turned it off", async () => {
      await everyone();
      // 2026-12-14 is a Monday; Brussels is an hour ahead of UTC in winter
      assert.equal(weeklyDue(new Date("2026-12-14T08:59:00Z")), false);
      assert.equal(weeklyDue(new Date("2026-12-14T09:00:00Z")), true);
      assert.equal(weeklyDue(new Date("2026-12-14T10:59:00Z")), true);
      assert.equal(weeklyDue(new Date("2026-12-14T11:00:00Z")), false);
      assert.equal(weeklyDue(new Date("2026-12-15T09:30:00Z")), false);
      // in summer, two hours ahead
      assert.equal(weeklyDue(new Date("2027-06-07T08:15:00Z")), true);
      assert.equal(weeklyDue(new Date("2027-06-07T07:59:00Z")), false);

      const monday = new Date("2026-12-14T09:20:00Z");
      const run = async (cron: boolean, now = monday) => {
        const ctx: Ctx = { ...base(null, now), cron };
        const response = await handle(ctx, { method: "GET", path: "/cron/weekly/winter", query: {}, body: undefined });
        return response;
      };
      // only the scheduler may run it
      assert.equal((await run(false)).status, 403);
      // not at another time
      assert.deepEqual((await run(true, new Date("2026-12-14T15:00:00Z"))).body, { sent: 0, reason: "notNow" });

      // Marc has turned it off
      const marcSession = await signIn("marc.dubois@northwind-foods.de", "yet-another-one");
      const { data: me } = await call<Me>(marcSession, "POST /auth/profile", { firstName: "Marc", lastName: "Dubois", locale: "fr", weeklyEmail: false });
      assert.equal(me.user?.weeklyEmail, false);
      const { data: status } = await call<WeeklyStatus>(admin, "GET /admin/weekly");
      assert.ok(status.enabled && status.waves > 0 && status.lastSentOn === null);

      const sentBefore = (await sql.all<{ count: number }>(`select count(*) as count from emails where kind = 'weekly'`))[0].count;
      const first = await run(true);
      assert.equal(first.status, 200);
      const { sent } = first.body as { sent: number };
      assert.equal(sent, status.recipients);
      const weekly = await sql.all<{ to_addr: string; subject: string; body: string; bcc: string }>(
        `select to_addr, subject, body, bcc from emails where kind = 'weekly' order by rowid desc limit ?`,
        [sent],
      );
      assert.equal(weekly.length, sent);
      assert.ok(!weekly.some((email) => email.to_addr === "marc.dubois@northwind-foods.de"));
      const annas = weekly.find((email) => email.to_addr === "anna.keller@northwind-foods.de");
      assert.ok(annas, "Anna gets it");
      assert.match(annas.subject, /^Omnibus waves open for booking: December 2026 – January 2027$/);
      assert.match(annas.body, /\nDecember 2026\n[A-Z][^\n]+: Questions by /);
      // a wave her team has booked says so, instead of its price
      const { data: annaView } = await call<PortalOverview>(anna, "GET /portal/overview");
      if (annaView.bookings.some((item) => item.wave.phase === "open" && item.wave.fieldworkStart < "2027-02-01")) {
        assert.match(annas.body, /Booked by your team/);
      }
      assert.match(annas.body, /Request a wave: https:\/\/example\.test\/portal\/\?view=waves&request=1/);
      assert.equal(annas.bcc, "omnibus@mainframemr.com");
      // once a week, however often it is called
      assert.deepEqual((await run(true, new Date("2026-12-14T09:50:00Z"))).body, { sent: 0, reason: "alreadySent" });
      assert.equal(
        (await sql.all<{ count: number }>(`select count(*) as count from emails where kind = 'weekly'`))[0].count,
        sentBefore + sent,
      );
      assert.equal((await call<WeeklyStatus>(admin, "GET /admin/weekly")).data.lastSentOn, "2026-12-14");

      // an admin can switch it off, and can send themselves a preview
      const { data: settings } = await call<Settings>(admin, "GET /admin/settings");
      await call(admin, "POST /admin/settings", { ...settings, weeklyEmail: false });
      assert.deepEqual((await run(true, new Date("2026-12-21T09:20:00Z"))).body, { sent: 0, reason: "off" });
      await call(admin, "POST /admin/settings", settings);
      const { data: preview } = await call<{ to: string }>(admin, "POST /admin/weekly/preview");
      assert.equal(preview.to, "alex.morgan@mainframe.eu");
      const [previewEmail] = await sql.all<{ bcc: string }>(`select bcc from emails where kind = 'weekly' order by rowid desc limit 1`);
      assert.equal(previewEmail.bcc, "");
      await fails("forbidden", call(anna, "POST /admin/weekly/preview"));

      await call(marcSession, "POST /auth/profile", { firstName: "Marc", lastName: "Dubois", locale: "fr", weeklyEmail: true });
    });

    test("the team's notification email: on the hour, 9:00–18:00 in Brussels, listing what is unread, when something is new", async () => {
      await everyone();
      // Brussels is an hour ahead of UTC in winter, two in summer; 2026-12-19 is a Saturday
      assert.equal(digestSlot(new Date("2026-12-14T07:59:00Z"), "weekdays"), null);
      assert.equal(digestSlot(new Date("2026-12-14T08:00:00Z"), "weekdays"), "2026-12-14T09");
      assert.equal(digestSlot(new Date("2026-12-14T17:14:00Z"), "weekdays"), "2026-12-14T18");
      assert.equal(digestSlot(new Date("2026-12-14T18:00:00Z"), "weekdays"), null);
      assert.equal(digestSlot(new Date("2027-06-07T07:05:00Z"), "weekdays"), "2027-06-07T09");
      assert.equal(digestSlot(new Date("2026-12-19T10:00:00Z"), "weekdays"), null);
      assert.equal(digestSlot(new Date("2026-12-19T10:00:00Z"), "everyDay"), "2026-12-19T11");
      assert.equal(digestSlot(new Date("2026-12-14T10:00:00Z"), "instant"), null);
      assert.equal(digestSlot(new Date("2026-12-14T10:00:00Z"), "off"), null);

      const at = (iso: string) => new Date(iso);
      const run = async (now: Date, cron = true) =>
        handle({ ...base(null, now), cron }, { method: "GET", path: "/cron/notifications", query: {}, body: undefined });
      const digests = () =>
        sql.all<{ to_addr: string; subject: string; body: string; html: string }>(
          `select to_addr, subject, body, html from emails where kind = 'team.digest' order by rowid`,
        );
      // only the scheduler may run it; in these tests the team is emailed straight away instead
      assert.equal((await run(at("2026-12-14T09:00:00Z"), false)).status, 403);
      assert.deepEqual((await run(at("2026-12-14T09:00:00Z"))).body, { sent: 0, reason: "off" });

      // the default: once an hour on weekdays, here to one address
      const { data: settings } = await call<Settings>(admin, "GET /admin/settings");
      const { data: saved } = await call<Settings>(admin, "POST /admin/settings", {
        ...settings,
        teamEmails: "weekdays",
        notifyEmails: "team@mainframe.test",
      });
      assert.equal(saved.teamEmails, "weekdays");
      await assert.rejects(
        call(admin, "POST /admin/settings", { ...settings, teamEmails: "sometimes" }),
        (error: Error & { fields?: Record<string, string> }) => error.fields?.teamEmails === "option",
      );
      await call(admin, "POST /admin/notifications/read", { all: true });
      assert.deepEqual((await run(at("2026-12-14T08:05:00Z"))).body, { sent: 0, reason: "nothingNew" });

      // what comes in: a wave request, and a question changed twice (one notification)
      const monday = (time: string) => at(`2026-12-14T${time}:00Z`);
      // sessions started that morning (those from the day before have ended)
      const signInAt = async (email: string, now: Date) =>
        (await call<Me>(null, "POST /auth/login", { email, password: DEMO_PASSWORD }, now)).session?.secret ?? "";
      const annaMonday = await signInAt("anna.keller@northwind-foods.de", monday("08:00"));
      const adminMonday = await signInAt("alex.morgan@mainframe.eu", monday("08:00"));
      const instantBefore = (await sql.all(`select id from emails where kind like 'team.%' and kind <> 'team.digest'`)).length;
      await call(annaMonday, "POST /portal/wave-requests", { market: "ca", startDate: "2027-02-01" }, monday("08:30"));
      const [question] = await sql.all<{ id: string; text: string; answers: string; text_en: string }>(
        `select q.id, q.text, q.answers, q.text_en from questions q
           join bookings b on b.id = q.booking_id join waves w on w.id = b.wave_id join users u on u.id = q.created_by
          where u.email = 'anna.keller@northwind-foods.de' and b.status = 'active' and w.questions_due >= '2026-12-14'
          limit 1`,
      );
      assert.ok(question, "Anna has a question she can still change");
      const change = (time: string, text: string) =>
        call(annaMonday, "POST /portal/questions/update", { id: question.id, text, answers: question.answers, instructions: "Single choice." }, monday(time));
      await change("08:35", `${question.text} (1)`);
      await change("08:45", `${question.text} (2)`);
      const updates = await sql.all(`select id from notifications where kind = 'questions.updated' and read_at is null`);
      assert.equal(updates.length, 1);
      // not emailed one by one
      assert.equal((await sql.all(`select id from emails where kind like 'team.%' and kind <> 'team.digest'`)).length, instantBefore);
      // nor before the hour
      assert.deepEqual((await run(monday("08:50"))).body, { sent: 0, reason: "alreadySent" });

      assert.deepEqual((await run(monday("09:02"))).body, { sent: 1, reason: "sent" });
      let [email] = await digests();
      assert.equal(email.to_addr, "team@mainframe.test");
      assert.equal(email.subject, "Omnibus: 2 new notifications");
      assert.match(email.body, /\nNew\nQuestion changed: Anna Keller \(Northwind Foods\) changed question \d+ of [^\n]+ · 09:45\nWave request: Anna Keller \(Northwind Foods\) would like a wave in Canada, from 1 February 2027 · 09:30\n/);
      assert.doesNotMatch(email.body, /Still unread/);
      assert.match(email.body, /Open the dashboard: https:\/\/example\.test\/admin\/\n/);
      assert.match(email.html, /Open the dashboard&nbsp;&rarr;/);

      // nothing new since: no email
      assert.deepEqual((await run(monday("10:01"))).body, { sent: 0, reason: "nothingNew" });
      // read on the dashboard: not listed again; the question changed once more: new
      const { data: dashboard } = await call<AdminDashboard>(adminMonday, "GET /admin/dashboard", {}, monday("10:10"));
      const requestNotice = dashboard.notifications.find((item) => item.kind === "waveRequest.new" && item.detail.market === "ca");
      await call(adminMonday, "POST /admin/notifications/read", { id: requestNotice?.id }, monday("10:10"));
      await change("10:30", `${question.text} (3)`);
      assert.deepEqual((await run(monday("11:00"))).body, { sent: 1, reason: "sent" });
      [, email] = await digests();
      assert.equal(email.subject, "Omnibus: 1 new notification");
      assert.match(email.body, /Question changed: .* · 11:30/);
      assert.doesNotMatch(email.body, /Wave request/);

      // a new one with an older one still unread: both, apart
      await call(annaMonday, "POST /portal/wave-requests", { market: "jp", startDate: "2027-03-01" }, monday("11:20"));
      assert.deepEqual((await run(monday("12:00"))).body, { sent: 1, reason: "sent" });
      [, , email] = await digests();
      assert.match(email.body, /\nNew\nWave request: [^\n]+Japan[^\n]+\n\nStill unread\nQuestion changed: /);

      // where it stands, and a preview for the admin
      const { data: status } = await call<TeamDigestStatus>(adminMonday, "GET /admin/team-digest", {}, monday("12:30"));
      assert.deepEqual(
        [status.mode, status.lastSentAt, status.lastCount, status.unread, status.fresh, status.recipients],
        ["weekdays", "2026-12-14T12:00:00.000Z", 1, 2, 0, ["team@mainframe.test"]],
      );
      const { data: preview } = await call<{ to: string; count: number }>(adminMonday, "POST /admin/team-digest/preview", {}, monday("12:30"));
      assert.deepEqual(preview, { to: "alex.morgan@mainframe.eu", count: 2 });
      assert.equal((await digests()).at(-1)?.to_addr, "alex.morgan@mainframe.eu");
      await fails("forbidden", call(annaMonday, "POST /admin/team-digest/preview", {}, monday("12:30")));

      // not after 18:59, nor at the weekend
      await call(annaMonday, "POST /portal/wave-requests", { market: "mx", startDate: "2027-03-01" }, monday("17:10"));
      assert.deepEqual((await run(monday("18:00"))).body, { sent: 0, reason: "notNow" });
      assert.deepEqual((await run(at("2026-12-19T09:00:00Z"))).body, { sent: 0, reason: "notNow" });

      await call(adminMonday, "POST /admin/settings", settings, monday("17:20"));
      await call(adminMonday, "POST /admin/notifications/read", { all: true }, monday("17:20"));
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
        ["wave requests from no one", `select count(*) as count from wave_requests where user_id not in (select id from users) or group_id not in (select id from client_groups) or (handled_by is not null and handled_by not in (select id from users))`],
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
        { clients: 0, groups: 0, bookings: 0, questions: 0, requests: 0, waveRequests: 0, meetings: 0, notifications: 0, emails: 0, waves: 0 },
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

    test("clear all data, keeping the client accounts: only what they did goes", async () => {
      admin = await signIn("alex.morgan@mainframe.eu");
      const { data: settingsBefore } = await call<Settings>(admin, "GET /admin/settings");
      // (the test above left one group, New Co, with one invited account)
      // an active account, with a booking, a question and a wave request
      const invite = await lastEmail("fresh.start@example.test");
      const token = /password\/\?token=([\w-]+)/.exec(invite.body)?.[1] ?? "";
      const { session } = await call<Me>(null, "POST /auth/password/set", { token, password: "a-long-password" });
      const fresh = session?.secret ?? "";
      const wave = { markets: ["de"], type: "standard", status: "published", sampleSize: 1000, basePriceCents: 47_000, includedQuestions: 3, extraPriceCents: 9_500, maxQuestions: null, notes: "", questionsDue: "2027-05-03", fieldworkStart: "2027-05-10", fieldworkEnd: "2027-05-19", deliveryDate: "2027-05-26" };
      const question = { text: "Which brands do you know?", answers: "", instructions: "Open question." };
      const { data: made } = await call<{ ids: string[] }>(admin, "POST /admin/waves/create", wave);
      await call(fresh, "POST /portal/book", { waveId: made.ids[0], languageConfirmed: true, questions: [question] });
      await call(fresh, "POST /portal/wave-requests", { market: "mx", startDate: "2027-03-01" });
      // a colleague who has not activated yet: the link in their email must go on working
      const { data: clientsBefore } = await call<AdminClients>(admin, "GET /admin/clients");
      const group = clientsBefore.groups[0];
      await call(admin, "POST /admin/users/create", {
        email: "not.yet@example.test", firstName: "Not", lastName: "Yet", role: "client", groupId: group.id, locale: "en", password: "",
      });
      const link = /password\/\?token=([\w-]+)/.exec((await lastEmail("not.yet@example.test")).body)?.[1] ?? "";
      assert.ok(link);
      // and a visitor's access request, still waiting
      await call(null, "POST /public/access-requests", {
        firstName: "Still", lastName: "Waiting", company: "Later Co", email: "still.waiting@example.test", vat: "FR12345678901", locale: "en",
      });

      const { data: counts } = await call<Record<string, number>>(admin, "GET /admin/data");
      assert.equal(counts.clients, 2);
      assert.equal(counts.groups, 1);
      for (const key of ["bookings", "questions", "requests", "waveRequests", "notifications", "emails", "waves"]) {
        assert.ok(counts[key] > 0, key);
      }

      const { data: cleared } = await call<{ deleted: Record<string, number> }>(admin, "POST /admin/data/clear", {
        confirm: "DELETE", waves: true, keepAccounts: true,
      });
      assert.deepEqual(cleared.deleted, { ...counts, clients: 0, groups: 0 });
      assert.deepEqual((await call<Record<string, number>>(admin, "GET /admin/data")).data, {
        clients: 2, groups: 1, bookings: 0, questions: 0, requests: 0, waveRequests: 0, meetings: 0, notifications: 0, emails: 0, waves: 0,
      });
      assert.deepEqual(await orphans(), []);
      assert.deepEqual((await call<Settings>(admin, "GET /admin/settings")).data, settingsBefore);
      assert.equal((await call<PublicWaves>(null, "GET /public/waves")).data.waves.length, 0);
      assert.equal((await call<AdminDashboard>(admin, "GET /admin/dashboard")).data.notifications.length, 0);

      // the accounts are as they were: in their group, still logged in, same password
      const { data: clientsAfter } = await call<AdminClients>(admin, "GET /admin/clients");
      assert.deepEqual(clientsAfter.users.map((user) => [user.email, user.status]).sort(), clientsBefore.users.map((user) => [user.email, user.status]).concat([["not.yet@example.test", "invited"]]).sort());
      assert.deepEqual(clientsAfter.groups.map((item) => [item.name, item.members, item.bookings]), [["New Co", 2, 0]]);
      const { data: me } = await call<Me>(fresh, "GET /auth/me");
      assert.equal(me.user?.group?.name, "New Co");
      const { data: overview } = await call<PortalOverview>(fresh, "GET /portal/overview");
      assert.equal(overview.bookings.length, 0);
      assert.equal(overview.waveRequests.length, 0);
      assert.equal(overview.team.members.length, 2);
      await signIn("fresh.start@example.test", "a-long-password");
      // the colleague's activation link still works
      const { data: info } = await call<{ kind: string; email: string }>(null, "GET /auth/password/token", { token: link });
      assert.equal(info.kind, "invite");
      await call(null, "POST /auth/password/set", { token: link, password: "another-long-password" });

      // and they carry on: a new wave, booked, and a new request
      const { data: next } = await call<{ ids: string[] }>(admin, "POST /admin/waves/create", wave);
      const { data: booked } = await call<PortalWave>(fresh, "POST /portal/book", { waveId: next.ids[0], languageConfirmed: true, questions: [question] });
      assert.equal(booked.booking?.questions.length, 1);
      await call(fresh, "POST /portal/wave-requests", { market: "mx", startDate: "2027-03-01" });
      assert.deepEqual(await orphans(), []);

      // without `keepAccounts`, the accounts go as before
      const { data: all } = await call<{ deleted: Record<string, number> }>(admin, "POST /admin/data/clear", { confirm: "DELETE", waves: true });
      assert.equal(all.deleted.clients, 2);
      assert.equal(all.deleted.groups, 1);
      await fails("session", call(fresh, "GET /portal/overview"));
      assert.deepEqual(await orphans(), []);
    });
  });
}
