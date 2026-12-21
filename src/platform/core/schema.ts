import type { Sql } from "./sql";

// The database. Dates are ISO strings: "2027-01-18" for a day,
// "2027-01-18T09:30:00.000Z" for a moment. Money is whole euro cents.
//
// Bump DATA_VERSION when a change here cannot be applied to an existing
// database by the statements below; the in-browser demo then starts afresh.
// (A server database needs a real migration at that point.)
// 2: meetings booked in a calendar (meeting_requests.starts_at)
// 3: the sample people's new addresses and password
// 4: free waves: 5 free questions, then the extra price (no question limit)
// 5: markets outside Europe in the sample schedule
// 6: base prices per market (settings.marketPrices)
// 7: questions carry their type and instructions (questions.text_en); wave requests
export const DATA_VERSION = 7;

const TABLES = [
  `create table if not exists settings (
    key text primary key,
    value text not null
  )`,

  // A client company. Everyone in a group shares its bookings and its price.
  `create table if not exists client_groups (
    id text primary key,
    name text not null,
    vat text not null default '',
    notes text not null default '',
    created_at text not null
  )`,

  `create table if not exists users (
    id text primary key,
    email text not null unique collate nocase,
    first_name text not null,
    last_name text not null,
    role text not null check (role in ('admin', 'client')),
    status text not null check (status in ('invited', 'active', 'disabled')),
    group_id text references client_groups (id),
    password_hash text,
    locale text not null default 'en',
    created_at text not null,
    last_login_at text,
    -- 1: a client gets the weekly email of upcoming waves (see weekly.ts)
    weekly_email integer not null default 1
  )`,

  // What the registration form sends. Becomes a user only when approved.
  `create table if not exists access_requests (
    id text primary key,
    first_name text not null,
    last_name text not null,
    company text not null,
    email text not null collate nocase,
    vat text not null,
    locale text not null default 'en',
    status text not null check (status in ('pending', 'approved', 'rejected')),
    note text not null default '',
    created_at text not null,
    decided_at text,
    decided_by text references users (id),
    user_id text references users (id)
  )`,

  // Meetings from the "Book a meeting" page. A visitor picks a free time in
  // the calendar (starts_at, UTC) and the meeting is booked; or, when no time
  // can be booked online, writes when suits them (times) and the team agrees
  // a time by email.
  `create table if not exists meeting_requests (
    id text primary key,
    first_name text not null,
    last_name text not null,
    company text not null,
    email text not null collate nocase,
    phone text not null default '',
    format text not null check (format in ('video', 'phone')),
    starts_at text,
    minutes integer not null default 30,
    times text not null default '',
    topic text not null default '',
    locale text not null default 'en',
    status text not null check (status in ('booked', 'pending', 'arranged', 'cancelled')),
    created_at text not null,
    handled_at text,
    handled_by text references users (id),
    -- a meeting booked on Cal.com: its booking's uid (see meetings.fromCal)
    cal_uid text
  )`,

  // Single-use links: account activation and password reset. Only the hash
  // of a link's secret is stored, as with sessions.
  `create table if not exists tokens (
    hash text primary key,
    user_id text not null references users (id),
    kind text not null check (kind in ('invite', 'reset')),
    expires_at text not null,
    used_at text
  )`,

  `create table if not exists sessions (
    hash text primary key,
    user_id text not null references users (id),
    created_at text not null,
    expires_at text not null
  )`,

  // One omnibus wave in one market, with its four dates and its price terms.
  `create table if not exists waves (
    id text primary key,
    market text not null,
    type text not null check (type in ('free', 'standard')),
    status text not null check (status in ('draft', 'published', 'cancelled')),
    questions_due text not null,
    fieldwork_start text not null,
    fieldwork_end text not null,
    delivery_date text not null,
    sample_size integer not null,
    base_price_cents integer not null,
    included_questions integer not null,
    extra_price_cents integer not null,
    max_questions integer,
    languages text not null,
    notes text not null default '',
    created_at text not null
  )`,
  `create index if not exists waves_by_start on waves (fieldwork_start)`,

  // A client group's place in a wave. The price terms are copied from the
  // wave when the booking is made, so later changes to a wave's price do not
  // change what was agreed.
  `create table if not exists bookings (
    id text primary key,
    wave_id text not null references waves (id),
    group_id text not null references client_groups (id),
    status text not null check (status in ('active', 'cancelled')),
    reference text not null default '',
    base_price_cents integer not null,
    included_questions integer not null,
    extra_price_cents integer not null,
    created_by text not null references users (id),
    created_at text not null,
    cancelled_at text,
    cancelled_by text references users (id)
  )`,
  // a group books a wave once; colleagues add to that booking
  `create unique index if not exists bookings_one_active
     on bookings (wave_id, group_id) where status = 'active'`,

  `create table if not exists questions (
    id text primary key,
    booking_id text not null references bookings (id),
    position integer not null,
    text text not null,
    answers text not null default '',
    -- the question's type and instructions ("Single choice", "Multiple
    -- choice, up to 3"…). Until December 2026 this was an optional English
    -- version of the question, hence the column's name.
    text_en text not null default '',
    created_by text not null references users (id),
    created_at text not null,
    updated_at text,
    updated_by text references users (id)
  )`,
  `create index if not exists questions_by_booking on questions (booking_id, position)`,

  // Who did what to a booking; shown to the team and to admins.
  `create table if not exists activity (
    id text primary key,
    at text not null,
    actor_id text not null references users (id),
    booking_id text not null references bookings (id),
    kind text not null,
    detail text not null default '{}'
  )`,
  `create index if not exists activity_by_booking on activity (booking_id, at)`,

  // The admin dashboard's inbox.
  `create table if not exists notifications (
    id text primary key,
    at text not null,
    kind text not null,
    detail text not null default '{}',
    read_at text
  )`,

  // Every email the platform sends, or would have sent.
  `create table if not exists emails (
    id text primary key,
    at text not null,
    to_addr text not null,
    subject text not null,
    body text not null,
    kind text not null,
    status text not null check (status in ('sent', 'logged', 'failed')),
    error text not null default '',
    html text not null default '',
    -- the copy sent to the team's own inbox (settings.bccEmail), if any
    bcc text not null default ''
  )`,

  // A client asking for a wave in a market (and month) that has none.
  `create table if not exists wave_requests (
    id text primary key,
    group_id text not null references client_groups (id),
    user_id text not null references users (id),
    market text not null,
    month text not null,
    note text not null default '',
    status text not null check (status in ('new', 'done')),
    created_at text not null,
    handled_at text,
    handled_by text references users (id),
    start_date text,
    base_price_cents integer,
    included_questions integer,
    extra_price_cents integer,
    -- approved, declined, or withdrawn by the client who asked
    outcome text not null default '',
    wave_id text,
    -- the team's message with its answer, also shown on the client's dashboard
    answer text not null default ''
  )`,

  `create table if not exists rate_limits (
    key text primary key,
    count integer not null,
    reset_at text not null
  )`,
];

export async function migrate(sql: Sql) {
  for (const statement of TABLES) await sql.run(statement);

  // Meetings booked on Cal.com (December 2026): databases made before have
  // no cal_uid column yet.
  const columns = await sql.all<{ name: string }>(`select name from pragma_table_info('meeting_requests')`);
  if (!columns.some((column) => column.name === "cal_uid")) {
    await sql.run(`alter table meeting_requests add column cal_uid text`);
  }
  await sql.run(
    `create unique index if not exists meetings_cal_uid on meeting_requests (cal_uid) where cal_uid is not null`,
  );
  // The designed version of each email (December 2026), shown on the admin's
  // Emails page; emails recorded before have only their plain text.
  const emailColumns = await sql.all<{ name: string }>(`select name from pragma_table_info('emails')`);
  if (!emailColumns.some((column) => column.name === "html")) {
    await sql.run(`alter table emails add column html text not null default ''`);
  }
  // December 2026: the Bcc copy of client emails, and the weekly email's opt-out
  if (!emailColumns.some((column) => column.name === "bcc")) {
    await sql.run(`alter table emails add column bcc text not null default ''`);
  }
  const userColumns = await sql.all<{ name: string }>(`select name from pragma_table_info('users')`);
  if (!userColumns.some((column) => column.name === "weekly_email")) {
    await sql.run(`alter table users add column weekly_email integer not null default 1`);
  }
  // December 18, 2026: a requested wave has a start date and a price, and is
  // approved (with its wave) or declined
  const requestColumns = await sql.all<{ name: string }>(`select name from pragma_table_info('wave_requests')`);
  for (const [name, type] of [
    ["start_date", "text"],
    ["base_price_cents", "integer"],
    ["included_questions", "integer"],
    ["extra_price_cents", "integer"],
    ["outcome", "text not null default ''"],
    ["wave_id", "text"],
    // December 21, 2026: the team's answer is kept, for the client's dashboard
    ["answer", "text not null default ''"],
  ]) {
    if (!requestColumns.some((column) => column.name === name)) {
      await sql.run(`alter table wave_requests add column ${name} ${type}`);
    }
  }
  // one meeting per time in the platform's own calendar; Cal.com keeps its
  // own calendar free of double bookings, and its meetings must never be
  // refused here
  await sql.run(`drop index if exists meetings_one_per_time`);
  await sql.run(
    `create unique index if not exists meetings_one_own_per_time
       on meeting_requests (starts_at) where status = 'booked' and cal_uid is null`,
  );
}
