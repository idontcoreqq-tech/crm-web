/** Удаляет локальную базу PGlite (.data/pglite). Потом: pnpm db:seed */
import "./env";
import { rmSync } from "node:fs";

const url = process.env.DATABASE_URL ?? "";
if (/^postgres(ql)?:\/\//.test(url)) {
  console.error("db:reset работает только со встроенной базой PGlite.");
  process.exit(1);
}
const dir = url.replace(/^pglite:\/\//, "") || "./.data/pglite";
rmSync(dir, { recursive: true, force: true });
console.log(`✔ Удалена локальная база: ${dir}`);
