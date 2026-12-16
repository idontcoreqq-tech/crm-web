import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EmployeeForm } from "@/components/employees/employee-form";
import { FadeIn } from "@/components/motion/fade-in";
import { requireAdmin } from "@/server/dal";
import { listWorkplaces } from "@/server/employees";

/** Страница зависит от сессии — ждёт сервер (см. (app)/layout.tsx). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("employees");
  return { title: t("newTitle") };
}

export default async function NewEmployeePage() {
  await requireAdmin();
  const [t, workplaces] = await Promise.all([getTranslations("employees"), listWorkplaces()]);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <FadeIn className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("newTitle")}</h1>
        <p className="text-muted-foreground">{t("newSubtitle")}</p>
      </FadeIn>
      <FadeIn delay={0.1}>
        <EmployeeForm mode="create" workplaces={workplaces} />
      </FadeIn>
    </div>
  );
}
