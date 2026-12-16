import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

/**
 * DATABASE_URL:
 *  - `postgres://...`  — настоящий PostgreSQL (node-postgres);
 *  - `pglite://./путь` или пусто — встроенный PostgreSQL (PGlite) в папке.
 *
 * PGlite работает в одном процессе: не запускайте `pnpm db:*`,
 * пока запущен `pnpm dev`.
 */
export function createDb(url = process.env.DATABASE_URL): {
  db: Db;
  kind: "pg" | "pglite";
  close: () => Promise<void>;
} {
  if (url && /^postgres(ql)?:\/\//.test(url)) {
    const db = drizzlePg(url, { schema });
    return { db, kind: "pg", close: () => db.$client.end() };
  }
  const dir = (url ?? "").replace(/^pglite:\/\//, "") || "./.data/pglite";
  mkdirSync(dirname(dir), { recursive: true });
  const client = new PGlite(dir);
  const db = drizzlePglite(client, { schema }) as unknown as Db;
  return { db, kind: "pglite", close: () => client.close() };
}

type DbHandle = ReturnType<typeof createDb>;
const g = globalThis as unknown as { __officeCrmDb?: DbHandle };

/** Одно подключение на процесс (переживает горячую перезагрузку в dev). */
export function getDbHandle(): DbHandle {
  return (g.__officeCrmDb ??= createDb());
}

/** База открывается лениво — при первом обращении. */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    const real = getDbHandle().db;
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
