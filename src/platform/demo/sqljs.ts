import type { Database } from "sql.js";
import type { Sql, SqlValue } from "../core/sql";

/** The platform's database interface on top of sql.js (SQLite in WebAssembly). */
export function sqlJs(db: Database): Sql {
  db.run("pragma foreign_keys = on");
  const sql: Sql = {
    async all<T>(query: string, args: SqlValue[] = []) {
      const statement = db.prepare(query);
      try {
        statement.bind(args);
        const rows: unknown[] = [];
        while (statement.step()) rows.push(statement.getAsObject());
        return rows as T[];
      } finally {
        statement.free();
      }
    },
    async run(query, args = []) {
      db.run(query, args);
      return db.getRowsModified();
    },
    async tx(work) {
      db.run("begin");
      try {
        const result = await work(sql);
        db.run("commit");
        return result;
      } catch (error) {
        db.run("rollback");
        throw error;
      }
    },
  };
  return sql;
}
