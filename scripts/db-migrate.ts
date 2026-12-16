import "./env";
import { getDbHandle } from "../src/server/db";

export async function runMigrations(handle = getDbHandle()) {
  const migrationsFolder = "./drizzle";
  if (handle.kind === "pg") {
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(handle.db, { migrationsFolder });
  } else {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await migrate(handle.db as any, { migrationsFolder });
  }
  return handle;
}

if (process.argv[1]?.includes("db-migrate")) {
  runMigrations()
    .then((handle) => handle.close())
    .then(() => console.log("✔ Миграции применены"))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
