import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { employees, user, workplaces } from "@/server/db/schema";
import type { EmployeeStatus, Role } from "@/server/db/schema";

export type EmployeeRow = {
  id: string;
  userId: string;
  fullName: string;
  position: string;
  username: string;
  role: Role;
  status: EmployeeStatus;
  workplaceId: string | null;
  workplaceCode: string | null;
  workplaceZone: string | null;
};

const employeeColumns = {
  id: employees.id,
  userId: employees.userId,
  fullName: employees.fullName,
  position: employees.position,
  username: user.username,
  role: user.role,
  status: employees.status,
  workplaceId: employees.workplaceId,
  workplaceCode: workplaces.code,
  workplaceZone: workplaces.zone,
};

function toRow(r: {
  username: string | null;
  role: string | null;
} & Omit<EmployeeRow, "username" | "role">): EmployeeRow {
  return { ...r, username: r.username ?? "", role: r.role === "admin" ? "admin" : "employee" };
}

/** Только для админа — вызывать после requireAdmin(). */
export async function listEmployees(): Promise<EmployeeRow[]> {
  const rows = await db
    .select(employeeColumns)
    .from(employees)
    .innerJoin(user, eq(user.id, employees.userId))
    .leftJoin(workplaces, eq(workplaces.id, employees.workplaceId))
    .orderBy(asc(employees.fullName));
  return rows.map(toRow);
}

export async function getEmployee(id: string): Promise<EmployeeRow | null> {
  const [row] = await db
    .select(employeeColumns)
    .from(employees)
    .innerJoin(user, eq(user.id, employees.userId))
    .leftJoin(workplaces, eq(workplaces.id, employees.workplaceId))
    .where(eq(employees.id, id))
    .limit(1);
  return row ? toRow(row) : null;
}

export type WorkplaceOption = {
  id: string;
  code: string;
  zone: string;
  occupantId: string | null;
  occupantName: string | null;
};

export async function listWorkplaces(): Promise<WorkplaceOption[]> {
  return db
    .select({
      id: workplaces.id,
      code: workplaces.code,
      zone: workplaces.zone,
      occupantId: employees.id,
      occupantName: employees.fullName,
    })
    .from(workplaces)
    .leftJoin(employees, eq(employees.workplaceId, workplaces.id))
    .orderBy(asc(workplaces.code));
}
