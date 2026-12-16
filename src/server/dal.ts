import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { employees, type EmployeeStatus, type Role } from "@/server/db/schema";

/** Узкий объект текущего пользователя — только то, что нужно интерфейсу. */
export type CurrentUser = {
  id: string;
  name: string;
  username: string;
  role: Role;
  employeeId: string | null;
  position: string | null;
  status: EmployeeStatus;
  workplace: { code: string; zone: string } | null;
};

/** Сессия проверяется на сервере (Better Auth) — один раз за запрос. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.banned) return null;

  const employee = await db.query.employees.findFirst({
    where: eq(employees.userId, session.user.id),
    with: { workplace: true },
  });

  return {
    id: session.user.id,
    name: session.user.name,
    username: session.user.username ?? "",
    role: session.user.role === "admin" ? "admin" : "employee",
    employeeId: employee?.id ?? null,
    position: employee?.position ?? null,
    status: employee?.status ?? "off_work",
    workplace: employee?.workplace
      ? { code: employee.workplace.code, zone: employee.workplace.zone }
      : null,
  };
});

/** Для страниц: нет входа — на страницу входа. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect({ href: "/login", locale: await getLocale() });
  }
  return user!;
}

/** Для страниц админа: сотруднику отдаём 404 (SPEC.md, раздел 2). */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") notFound();
  return user;
}

/** Для Server Actions: без редиректов, просто null, если прав нет. */
export async function getAdminForAction(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user : null;
}
