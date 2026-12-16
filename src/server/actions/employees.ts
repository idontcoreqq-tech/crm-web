"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import {
  type ActionResult,
  type EmployeeField,
  type ErrorCode,
  NO_WORKPLACE,
  createEmployeeSchema,
  updateEmployeeSchema,
} from "@/lib/validation/employee";
import { auth } from "@/server/auth";
import { loginEmail } from "@/server/auth/options";
import { getAdminForAction } from "@/server/dal";
import { db } from "@/server/db";
import { employees, user, workplaces } from "@/server/db/schema";

function fieldErrorsFrom(error: z.ZodError): ActionResult {
  const fieldErrors: Partial<Record<EmployeeField, ErrorCode>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as EmployeeField;
    fieldErrors[field] ??= (issue.message as ErrorCode) || "generic";
  }
  return { ok: false, fieldErrors };
}

async function usernameTaken(username: string, exceptUserId?: string) {
  const found = await db.query.user.findFirst({
    columns: { id: true },
    where: exceptUserId
      ? and(eq(user.username, username), ne(user.id, exceptUserId))
      : eq(user.username, username),
  });
  return Boolean(found);
}

/** null — место свободно, иначе код ошибки. */
async function checkWorkplace(
  workplaceId: string | null,
  exceptEmployeeId?: string,
): Promise<ErrorCode | null> {
  if (!workplaceId) return null;
  const place = await db.query.workplaces.findFirst({
    columns: { id: true },
    where: eq(workplaces.id, workplaceId),
  });
  if (!place) return "workplaceNotFound";
  const occupant = await db.query.employees.findFirst({
    columns: { id: true },
    where: exceptEmployeeId
      ? and(eq(employees.workplaceId, workplaceId), ne(employees.id, exceptEmployeeId))
      : eq(employees.workplaceId, workplaceId),
  });
  return occupant ? "workplaceTaken" : null;
}

function refresh() {
  revalidatePath("/[locale]", "layout");
}

export async function createEmployee(input: unknown): Promise<ActionResult> {
  const admin = await getAdminForAction();
  if (!admin) return { ok: false, error: "forbidden" };

  const parsed = createEmployeeSchema.safeParse(input);
  if (!parsed.success) return fieldErrorsFrom(parsed.error);
  const data = parsed.data;
  const workplaceId = data.workplaceId === NO_WORKPLACE ? null : data.workplaceId;

  if (await usernameTaken(data.username)) {
    return { ok: false, fieldErrors: { username: "usernameTaken" } };
  }
  const placeError = await checkWorkplace(workplaceId);
  if (placeError) return { ok: false, fieldErrors: { workplaceId: placeError } };

  let createdUserId: string | null = null;
  try {
    // Better Auth сам хэширует пароль и ещё раз проверяет права админа.
    const { user: created } = await auth.api.createUser({
      headers: await headers(),
      body: {
        email: loginEmail(data.username),
        password: data.password,
        name: data.fullName,
        role: data.role,
        data: { username: data.username, displayUsername: data.username },
      },
    });
    createdUserId = created.id;

    const [employee] = await db
      .insert(employees)
      .values({
        userId: created.id,
        fullName: data.fullName,
        position: data.position,
        workplaceId,
      })
      .returning({ id: employees.id });

    refresh();
    return { ok: true, id: employee.id };
  } catch (error) {
    console.error("createEmployee", error);
    // Не оставляем учётную запись без карточки сотрудника.
    if (createdUserId) await db.delete(user).where(eq(user.id, createdUserId));
    return { ok: false, error: "generic" };
  }
}

export async function updateEmployee(
  employeeId: string,
  input: unknown,
): Promise<ActionResult> {
  const admin = await getAdminForAction();
  if (!admin) return { ok: false, error: "forbidden" };

  if (!z.uuid().safeParse(employeeId).success) return { ok: false, error: "notFound" };
  const parsed = updateEmployeeSchema.safeParse(input);
  if (!parsed.success) return fieldErrorsFrom(parsed.error);
  const data = parsed.data;
  const workplaceId = data.workplaceId === NO_WORKPLACE ? null : data.workplaceId;

  const employee = await db.query.employees.findFirst({
    where: eq(employees.id, employeeId),
  });
  if (!employee) return { ok: false, error: "notFound" };

  if (employee.userId === admin.id && data.role !== "admin") {
    return { ok: false, fieldErrors: { role: "selfDemote" } };
  }
  if (await usernameTaken(data.username, employee.userId)) {
    return { ok: false, fieldErrors: { username: "usernameTaken" } };
  }
  const placeError = await checkWorkplace(workplaceId, employee.id);
  if (placeError) return { ok: false, fieldErrors: { workplaceId: placeError } };

  try {
    await db.transaction(async (tx) => {
      await tx
        .update(user)
        .set({
          name: data.fullName,
          username: data.username,
          displayUsername: data.username,
          email: loginEmail(data.username),
          role: data.role,
        })
        .where(eq(user.id, employee.userId));
      await tx
        .update(employees)
        .set({ fullName: data.fullName, position: data.position, workplaceId })
        .where(eq(employees.id, employee.id));
    });

    if (data.password) {
      await auth.api.setUserPassword({
        headers: await headers(),
        body: { userId: employee.userId, newPassword: data.password },
      });
    }

    refresh();
    return { ok: true, id: employee.id };
  } catch (error) {
    console.error("updateEmployee", error);
    return { ok: false, error: "generic" };
  }
}
