import type { BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, username } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, userAc } from "better-auth/plugins/admin/access";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import { PASSWORD_MIN, USERNAME_RE } from "@/lib/validation/employee";

export { PASSWORD_MIN };

/** Технический email для Better Auth: вход идёт по логину, email не показываем. */
export const loginEmail = (username: string) => `${username}@example.com`;

/** Две роли: админ (всё) и сотрудник (без прав на управление пользователями). */
const ac = createAccessControl(defaultStatements);
export const roles = {
  admin: ac.newRole(adminAc.statements),
  employee: ac.newRole(userAc.statements),
};

/**
 * Общие настройки Better Auth (без привязки к Next.js), чтобы ими
 * пользовались и сайт, и скрипт `pnpm db:seed`.
 * Пароли хэшируются (scrypt) и хранятся только в account.password.
 */
export const baseAuthOptions = {
  appName: "Офис-CRM",
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    // Регистрации нет: учётные записи создаёт только админ.
    disableSignUp: true,
    minPasswordLength: PASSWORD_MIN,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 дней
    updateAge: 60 * 60 * 24,
  },
  telemetry: { enabled: false },
  ...(process.env.NODE_ENV !== "production"
    ? {
        trustedOrigins: ["http://localhost:*", "http://127.0.0.1:*"],
      }
    : {}),
  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 30,
      usernameValidator: (value) => USERNAME_RE.test(value),
    }),
    admin({ ac, roles, defaultRole: "employee", adminRoles: ["admin"] }),
  ],
} satisfies BetterAuthOptions;
