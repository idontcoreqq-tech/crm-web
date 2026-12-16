import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { EmployeeForm } from "@/components/employees/employee-form";
import { FadeIn } from "@/components/motion/fade-in";
import { NO_WORKPLACE } from "@/lib/validation/employee";
import { requireAdmin } from "@/server/dal";
import { getEmployee, listWorkplaces } from "@/server/employees";

/** Страница зависит от сессии — ждёт сервер (см. (app)/layout.tsx). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("employees");
  return { title: t("editTitle") };
}

export default async function EditEmployeePage({ params }: PageProps<"/[locale]/employees/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [t, employee, workplaces] = await Promise.all([
    getTranslations("employees"),
    getEmployee(id),
    listWorkplaces(),
  ]);
  if (!employee) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <FadeIn className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("editTitle")}</h1>
        <p className="text-muted-foreground">{t("editSubtitle")}</p>
      </FadeIn>
      <FadeIn delay={0.1}>
        <EmployeeForm
          mode="edit"
          employeeId={employee.id}
          isSelf={employee.userId === admin.id}
          workplaces={workplaces}
          defaults={{
            fullName: employee.fullName,
            position: employee.position,
            username: employee.username,
            role: employee.role,
            workplaceId: employee.workplaceId ?? NO_WORKPLACE,
          }}
        />
      </FadeIn>
    </div>
  );
}
