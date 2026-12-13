// The one thing the platform needs from a database: run SQLite statements.
//
// Two things implement it:
// · src/platform/server/database.ts – libSQL (a SQLite file, or Turso)
// · src/platform/demo/runtime.ts    – sql.js, SQLite compiled for the browser
//
// Everything in src/platform/core talks to this interface only, so the same
// rules run on a server and in the in-browser demo.

export type SqlValue = string | number | null;
export type Row = Record<string, SqlValue>;

export interface Sql {
  /** Runs a query and returns its rows. */
  all<T = Row>(query: string, args?: SqlValue[]): Promise<T[]>;
  /** Runs a statement and returns how many rows it changed. */
  run(query: string, args?: SqlValue[]): Promise<number>;
  /** Runs `work` in a transaction: either all of it is applied, or none. */
  tx<T>(work: (sql: Sql) => Promise<T>): Promise<T>;
}

export async function one<T = Row>(sql: Sql, query: string, args?: SqlValue[]): Promise<T | null> {
  const rows = await sql.all<T>(query, args);
  return rows[0] ?? null;
}
