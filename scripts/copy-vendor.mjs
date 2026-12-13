// Copies the in-browser SQLite build (sql.js) into public/, where the demo
// version of the site loads it from. Runs before `npm run dev` and
// `npm run build`; the copies are not committed.

import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules", "sql.js", "dist");
const to = join(root, "public", "vendor", "sqljs");

mkdirSync(to, { recursive: true });
for (const file of ["sql-wasm.js", "sql-wasm.wasm"]) {
  copyFileSync(join(from, file), join(to, file));
}
console.log("copied sql.js to public/vendor/sqljs");
