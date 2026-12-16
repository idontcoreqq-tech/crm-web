import { ArrowRight, Armchair, BadgeCheck, Briefcase, Clock, Sparkles, UserRound, Users } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { FadeIn, TiltCard } from "@/components/motion/fade-in";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/server/dal";
import { listEmployees, listWorkplaces } from "@/server/employees";

/** Страница зависит от сессии — ждёт сервер (см. (app)/layout.tsx). */
export const instant = false;

export default async function HomePage() {
  const user = await requireUser();
  const t = await getTranslations();
  const format = await getFormatter();
  const today = format.dateTime(new Date(), { weekday: "long", day: "numeric", month: "long" });

  const rows = [
    { icon: Briefcase, label: t("home.position"), value: user.position ?? "—" },
    { icon: UserRound, label: t("home.username"), value: `@${user.username}` },
    {
      icon: Armchair,
      label: t("home.workplace"),
      value: user.workplace
        ? `${user.workplace.code} · ${t(`zones.${user.workplace.zone}` as "zones.dev")}`
        : t("home.noWorkplace"),
    },
    { icon: BadgeCheck, label: t("home.role"), value: t(`roles.${user.role}`) },
  ];

  let team: { employees: number; free: number } | null = null;
  if (user.role === "admin") {
    const [employees, places] = await Promise.all([listEmployees(), listWorkplaces()]);
    team = { employees: employees.length, free: places.filter((p) => !p.occupantId).length };
  }

  return (
    <div className="space-y-8">
      <FadeIn className="space-y-2">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="size-4" /> {t("home.today", { date: today })}
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {t("home.greeting", { name: user.name.split(" ")[0] })}
        </h1>
      </FadeIn>

      <div className="grid gap-6 lg:grid-cols-3">
        <FadeIn delay={0.1} className="lg:col-span-2">
          <TiltCard>
            <Card className="glass">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="font-heading">{t("home.profile")}</CardTitle>
                <StatusBadge status={user.status} />
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                {rows.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-3 rounded-xl border bg-background/50 p-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs text-muted-foreground">{label}</div>
                      <div className="truncate font-medium">{value}</div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TiltCard>
        </FadeIn>

        <FadeIn delay={0.2}>
          {team ? (
            <TiltCard className="h-full">
              <Card className="h-full overflow-hidden bg-gradient-to-br from-primary to-brand-2 text-primary-foreground">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 font-heading">
                    <Users className="size-5" /> {t("home.adminTitle")}
                  </CardTitle>
                  <CardDescription className="text-primary-foreground/80">{t("home.adminText")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">{t("home.employeesCount", { count: team.employees })}</Badge>
                    <Badge variant="secondary">{t("home.freePlaces", { count: team.free })}</Badge>
                  </div>
                  <Button asChild variant="secondary" className="w-full">
                    <Link href="/employees">
                      {t("home.openEmployees")} <ArrowRight />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </TiltCard>
          ) : (
            <Card className="glass h-full border-dashed">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-heading">
                  <Sparkles className="size-5 text-primary" /> {t("home.comingSoon")}
                </CardTitle>
                <CardDescription>{t("home.comingSoonText")}</CardDescription>
              </CardHeader>
            </Card>
          )}
        </FadeIn>
      </div>
    </div>
  );
}
