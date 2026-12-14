import type { Database, SqlJsStatic } from "sql.js";
import type { Ctx } from "../core/context";
import { handle, type ApiRequest, type ApiResponse } from "../core/router";
import { DATA_VERSION, migrate } from "../core/schema";
import { ensureSettings, extendDemoSchedule, seedDemo } from "../core/seed";
import { BASE_PATH } from "../mode";
import { DB_KEY } from "./keys";
import { sqlJs } from "./sqljs";

/* ------------------------------------------------------------------ */
/* The platform, running in the browser.                               */
/*                                                                     */
/* The demo site has no server. The same request handlers a server     */
/* would run are run here instead, against SQLite compiled to          */
/* WebAssembly (sql.js). The database is kept in this browser's        */
/* localStorage, so a visitor's changes survive a reload – and are     */
/* seen by nobody else. No email leaves the browser: emails are only   */
/* recorded, and shown on the admin's Emails page.                     */
/* ------------------------------------------------------------------ */

// DB_KEY is shared with ./public.ts, which checks whether the demo has started
// which save of the database a tab has loaded: tabs notice each other's saves
const REV_KEY = "mainframe:demo:rev";
const VERSION_KEY = "mainframe:demo:version";
const SESSION_KEY = "mainframe:demo:session";

// fewer rounds than a server uses: this runs on the visitor's own machine,
// and protects nothing but demo accounts
const PASSWORD_ITERATIONS = 20_000;

type InitSqlJs = (config: { locateFile: (file: string) => string }) => Promise<SqlJsStatic>;

/** sql.js is loaded as a plain script (it is not written to be bundled). */
function loadSqlJs(): Promise<SqlJsStatic> {
  const folder = `${BASE_PATH}/vendor/sqljs`;
  // the script defines this global function when it has run
  const init = () => (window as unknown as { initSqlJs?: InitSqlJs }).initSqlJs;
  return new Promise((resolve, reject) => {
    const start = () => init()!({ locateFile: (file) => `${folder}/${file}` }).then(resolve, reject);
    if (init()) return start();
    const script = document.createElement("script");
    script.src = `${folder}/sql-wasm.js`;
    script.onload = start;
    script.onerror = () => reject(new Error("could not load sql.js"));
    document.head.append(script);
  });
}

function toBase64(bytes: Uint8Array) {
  let text = "";
  for (let start = 0; start < bytes.length; start += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  }
  return btoa(text);
}

const fromBase64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

/** The session secret: this tab only, or this browser when "keep me logged in" was ticked. */
const session = {
  read: () => sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY),
  write(secret: string, persistent: boolean) {
    this.clear();
    (persistent ? localStorage : sessionStorage).setItem(SESSION_KEY, secret);
  },
  clear() {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  },
};

type Runtime = { db: Database; rev: string | null };

let SQL: Promise<SqlJsStatic> | null = null;
let runtime: Runtime | null = null;

const context = (db: Database): Ctx => ({
  sql: sqlJs(db),
  now: new Date(),
  session: session.read(),
  ip: "browser",
  siteUrl: `${window.location.origin}${BASE_PATH}`,
  demo: true,
  passwordIterations: PASSWORD_ITERATIONS,
  deliver: null,
  outbox: [],
  out: {},
});

function save(current: Runtime) {
  const rev = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  localStorage.setItem(DB_KEY, toBase64(current.db.export()));
  localStorage.setItem(REV_KEY, rev);
  localStorage.setItem(VERSION_KEY, String(DATA_VERSION));
  current.rev = rev;
  // exporting resets this connection's settings
  current.db.run("pragma foreign_keys = on");
}

/** Opens this browser's database, creating and filling it on the first visit. */
async function open(): Promise<Runtime> {
  const sqlite = await (SQL ??= loadSqlJs());
  const stored = localStorage.getItem(DB_KEY);
  const current = localStorage.getItem(VERSION_KEY) === String(DATA_VERSION);

  if (stored && current) {
    try {
      const opened: Runtime = { db: new sqlite.Database(fromBase64(stored)), rev: localStorage.getItem(REV_KEY) };
      const ctx = context(opened.db);
      await migrate(ctx.sql);
      // a demo left alone for months still has waves to book
      if (await extendDemoSchedule(ctx)) save(opened);
      return opened;
    } catch {
      // unreadable: start again below
    }
  }

  const created: Runtime = { db: new sqlite.Database(), rev: null };
  const ctx = context(created.db);
  await migrate(ctx.sql);
  await ensureSettings(ctx.sql);
  await seedDemo(ctx);
  session.clear();
  save(created);
  return created;
}

// one request at a time, as the database has one connection
let queue: Promise<unknown> = Promise.resolve();

/** Answers an API request in the browser. */
export function demoHandle(request: ApiRequest): Promise<ApiResponse> {
  const work = async () => {
    // another tab saved since we loaded: take its database
    if (runtime && runtime.rev !== localStorage.getItem(REV_KEY)) {
      runtime.db.close();
      runtime = null;
    }
    runtime ??= await open();

    const ctx = context(runtime.db);
    const response = await handle(ctx, request);
    if (ctx.out.session === null) session.clear();
    else if (ctx.out.session) session.write(ctx.out.session.secret, ctx.out.session.persistent);
    // failed logins and the like also change the database (rate limits)
    if (request.method !== "GET") save(runtime);
    return response;
  };
  const result = queue.then(work, work);
  queue = result.catch(() => undefined);
  return result;
}

/** Throws the demo's data away; the next request starts from the sample data. */
export function demoReset() {
  const work = async () => {
    runtime?.db.close();
    runtime = null;
    for (const key of [DB_KEY, REV_KEY, VERSION_KEY]) localStorage.removeItem(key);
    session.clear();
  };
  const result = queue.then(work, work);
  queue = result.catch(() => undefined);
  return result;
}
