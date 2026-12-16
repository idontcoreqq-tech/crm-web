import { z } from "zod";

/**
 * Общая схема формы сотрудника (браузер + сервер).
 * Сообщения — ключи переводов из раздела `errors`.
 */
export const USERNAME_RE = /^[a-z0-9._]{3,30}$/;
export const PASSWORD_MIN = 8;
export const NO_WORKPLACE = "none";

const text = (max: number) =>
  z.string().trim().min(1, "required").max(max, "tooLong");

const base = {
  fullName: text(120),
  position: text(120),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(USERNAME_RE, "usernameInvalid"),
  role: z.enum(["admin", "employee"]),
  workplaceId: z.union([z.uuid(), z.literal(NO_WORKPLACE)]),
};

export const createEmployeeSchema = z.object({
  ...base,
  password: z.string().min(PASSWORD_MIN, "passwordShort").max(128, "tooLong"),
});

export const updateEmployeeSchema = z.object({
  ...base,
  // Пусто — пароль не меняем
  password: z.union([
    z.literal(""),
    z.string().min(PASSWORD_MIN, "passwordShort").max(128, "tooLong"),
  ]),
});

export type CreateEmployeeInput = z.input<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.input<typeof updateEmployeeSchema>;
export type EmployeeField = keyof CreateEmployeeInput;

export type ErrorCode =
  | "required"
  | "tooLong"
  | "usernameInvalid"
  | "usernameTaken"
  | "passwordShort"
  | "workplaceTaken"
  | "workplaceNotFound"
  | "notFound"
  | "forbidden"
  | "selfDemote"
  | "generic";

export type ActionResult =
  | { ok: true; id: string }
  | {
      ok: false;
      error?: ErrorCode;
      fieldErrors?: Partial<Record<EmployeeField, ErrorCode>>;
    };
