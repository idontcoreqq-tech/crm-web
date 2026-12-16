/**
 * Заполняет базу ВЫМЫШЛЕННЫМИ данными: рабочие места, 1 админ, 5 сотрудников.
 * Пароли берутся из .env.local (SEED_ADMIN_PASSWORD, SEED_EMPLOYEE_PASSWORD).
 * Запуск: pnpm db:seed  (dev-сервер должен быть остановлен — PGlite однопроцессный).
 */
import "./env";
import { betterAuth } from "better-auth";
import { eq } from "drizzle-orm";
import { getDbHandle } from "../src/server/db";
import { employees, user, workplaces } from "../src/server/db/schema";
import { baseAuthOptions, loginEmail, PASSWORD_MIN } from "../src/server/auth/options";
import { runMigrations } from "./db-migrate";

const WORKPLACES = [
  ...[1, 2, 3, 4, 5, 6].map((n) => ({
    code: `A-0${n}`,
    zone: "dev",
    x: 60 + ((n - 1) % 3) * 110,
    y: n <= 3 ? 80 : 180,
  })),
  ...[1, 2, 3].map((n) => ({ code: `B-0${n}`, zone: "design", x: 480 + (n - 1) * 110, y: 80 })),
  ...[1, 2, 3].map((n) => ({ code: `C-0${n}`, zone: "management", x: 480 + (n - 1) * 110, y: 300 })),
  { code: "D-01", zone: "director", x: 90, y: 360 },
];

type Person = {
  username: string;
  fullName: string;
  position: string;
  phone: string;
  workplace: string;
  role: "admin" | "employee";
};

// Все люди вымышленные, телефоны заведомо ненастоящие.
const PEOPLE: Person[] = [
  { username: "admin", fullName: "Нигора Ахмедова", position: "Руководитель студии", phone: "+998 90 000-00-01", workplace: "D-01", role: "admin" },
  { username: "kamila", fullName: "Камила Юсупова", position: "Frontend-разработчик", phone: "+998 90 000-00-11", workplace: "A-01", role: "employee" },
  { username: "timur", fullName: "Тимур Рахимов", position: "Backend-разработчик", phone: "+998 90 000-00-12", workplace: "A-02", role: "employee" },
  { username: "sardor", fullName: "Сардор Алиев", position: "QA-инженер", phone: "+998 90 000-00-13", workplace: "A-03", role: "employee" },
  { username: "dilshod", fullName: "Дильшод Каримов", position: "UI/UX-дизайнер", phone: "+998 90 000-00-14", workplace: "B-01", role: "employee" },
  { username: "anna", fullName: "Анна Ким", position: "Менеджер проектов", phone: "+998 90 000-00-15", workplace: "C-01", role: "employee" },
];

function requirePassword(name: string): string {
  const value = process.env[name];
  if (!value || value.length < PASSWORD_MIN) {
    throw new Error(`В .env.local не задан ${name} (минимум ${PASSWORD_MIN} символов)`);
  }
  return value;
}

async function main() {
  const adminPassword = requirePassword("SEED_ADMIN_PASSWORD");
  const employeePassword = requirePassword("SEED_EMPLOYEE_PASSWORD");

  const handle = await runMigrations(getDbHandle());
  const { db } = handle;
  const auth = betterAuth(baseAuthOptions);

  const existing = await db.query.user.findFirst({ where: eq(user.username, "admin") });
  if (existing) {
    console.log("База уже заполнена — пропускаю. Для чистой базы: pnpm db:reset");
    await handle.close();
    return;
  }

  const places = await db
    .insert(workplaces)
    .values(WORKPLACES)
    .onConflictDoNothing()
    .returning();
  const placeId = new Map(places.map((p) => [p.code, p.id]));

  for (const person of PEOPLE) {
    const { user: created } = await auth.api.createUser({
      body: {
        email: loginEmail(person.username),
        password: person.role === "admin" ? adminPassword : employeePassword,
        name: person.fullName,
        role: person.role,
        data: { username: person.username, displayUsername: person.username },
      },
    });
    await db.insert(employees).values({
      userId: created.id,
      fullName: person.fullName,
      position: person.position,
      phone: person.phone,
      workplaceId: placeId.get(person.workplace) ?? null,
    });
    console.log(`  + ${person.role === "admin" ? "админ    " : "сотрудник"} ${person.username.padEnd(8)} ${person.fullName}`);
  }

  console.log(`✔ Готово: ${places.length} рабочих мест, ${PEOPLE.length} пользователей.`);
  console.log("  Пароли — в .env.local (SEED_ADMIN_PASSWORD, SEED_EMPLOYEE_PASSWORD).");
  await handle.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
