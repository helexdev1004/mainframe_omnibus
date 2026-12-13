import { createClient, type Client, type InValue, type Transaction } from "@libsql/client";
import type { Sql, SqlValue } from "../core/sql";

// The platform's database interface on top of libSQL: a SQLite file on this
// machine ("file:/path/to.db") or a hosted database ("libsql://…", Turso).

/** Lets one piece of work through at a time. */
function queue() {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(work: () => Promise<T>): Promise<T> => {
    const run = last.then(work, work);
    last = run.catch(() => undefined);
    return run;
  };
}

export function openLibsql(url: string, authToken?: string): { sql: Sql; client: Client } {
  const client = createClient({ url, authToken });
  // A SQLite file has one writer. Requests arrive together, so their work is
  // lined up here instead of failing with "database is locked". (A hosted
  // database does its own queueing.)
  const local = url.startsWith("file:");
  const inTurn = local ? queue() : <T>(work: () => Promise<T>) => work();

  const on = (target: Client | Transaction): Pick<Sql, "all" | "run"> => ({
    async all<T>(query: string, args: SqlValue[] = []) {
      const result = await target.execute({ sql: query, args: args as InValue[] });
      return result.rows.map((row) => ({ ...row })) as T[];
    },
    async run(query, args = []) {
      const result = await target.execute({ sql: query, args: args as InValue[] });
      return result.rowsAffected;
    },
  });

  const direct = on(client);
  const sql: Sql = {
    all: (query, args) => inTurn(() => direct.all(query, args)),
    run: (query, args) => inTurn(() => direct.run(query, args)),
    tx: (work) =>
      inTurn(async () => {
        const transaction = await client.transaction("write");
        // inside a transaction, statements go to it directly: the turn is held
        const inside: Sql = { ...on(transaction), tx: (nested) => nested(inside) };
        try {
          const result = await work(inside);
          await transaction.commit();
          return result;
        } catch (error) {
          await transaction.rollback();
          throw error;
        } finally {
          transaction.close();
        }
      }),
  };
  return { sql, client };
}
