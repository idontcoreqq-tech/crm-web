import { UserPlus } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EmployeesTable } from "@/components/employees/employees-table";
import { FadeIn } from "@/components/motion/fade-in";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/server/dal";
import { listEmployees } from "@/server/employees";

/** Страница зависит от сессии — ждёт сервер (см. (app)/layout.tsx). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("employees");
  return { title: t("title") };
}

export default async function EmployeesPage() {
  const admin = await requireAdmin();
  const [t, rows] = await Promise.all([getTranslations("employees"), listEmployees()]);

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button asChild size="lg">
          <Link href="/employees/new">
            <UserPlus /> {t("add")}
          </Link>
        </Button>
      </FadeIn>
      <FadeIn delay={0.1}>
        <EmployeesTable rows={rows} currentUserId={admin.id} />
      </FadeIn>
    </div>
  );
}
