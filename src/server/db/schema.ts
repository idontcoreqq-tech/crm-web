import { relations } from "drizzle-orm";
import {
  boolean,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};

/* ------------------------------------------------------------------ */
/* Better Auth: учётные записи, сессии. Поля — по требованиям Better   */
/* Auth + плагины username и admin. Пароль хранится только как хэш     */
/* (scrypt) в account.password.                                        */
/* ------------------------------------------------------------------ */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  // плагин username: логин для входа
  username: text("username").unique(),
  displayUsername: text("display_username"),
  // плагин admin: роль `admin` | `employee`
  role: text("role").default("employee"),
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires", { withTimezone: true }),
  ...timestamps,
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  impersonatedBy: text("impersonated_by"),
  ...timestamps,
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", {
    withTimezone: true,
  }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
    withTimezone: true,
  }),
  scope: text("scope"),
  /** Хэш пароля. Открытым текстом пароль нигде не хранится. */
  password: text("password"),
  ...timestamps,
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ...timestamps,
});

/* ------------------------------------------------------------------ */
/* Офис                                                                */
/* ------------------------------------------------------------------ */

export const employeeStatus = pgEnum("employee_status", [
  "off_work",
  "out_of_office",
  "in_office",
]);

export const workplaces = pgTable("workplaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Номер места, напр. `A-03` */
  code: text("code").notNull().unique(),
  zone: text("zone").notNull(),
  /** Положение на SVG-плане офиса */
  x: real("x").notNull(),
  y: real("y").notNull(),
  width: real("width").notNull().default(60),
  height: real("height").notNull().default(40),
  ...timestamps,
});

export const employees = pgTable("employees", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  position: text("position").notNull(),
  phone: text("phone"),
  avatarUrl: text("avatar_url"),
  /** Одно место — один сотрудник */
  workplaceId: uuid("workplace_id")
    .unique()
    .references(() => workplaces.id, { onDelete: "set null" }),
  status: employeeStatus("status").default("off_work").notNull(),
  ...timestamps,
});

export const userRelations = relations(user, ({ one }) => ({
  employee: one(employees),
}));

export const employeeRelations = relations(employees, ({ one }) => ({
  user: one(user, { fields: [employees.userId], references: [user.id] }),
  workplace: one(workplaces, {
    fields: [employees.workplaceId],
    references: [workplaces.id],
  }),
}));

export const workplaceRelations = relations(workplaces, ({ one }) => ({
  employee: one(employees),
}));

export type Role = "admin" | "employee";
export type EmployeeStatus = (typeof employeeStatus.enumValues)[number];
