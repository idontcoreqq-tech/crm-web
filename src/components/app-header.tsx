"use client";

import { LogOut, Home, Users } from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getPathname, Link, usePathname } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

export type HeaderUser = { name: string; username: string; role: "admin" | "employee" };

export function AppHeader({ user }: { user: HeaderUser }) {
  const t = useTranslations();
  const pathname = usePathname();
  const locale = useLocale();
  const [pending, startTransition] = useTransition();

  const links = [
    { href: "/", label: t("nav.home"), icon: Home, match: (p: string) => p === "/" },
    ...(user.role === "admin"
      ? [{ href: "/employees", label: t("nav.employees"), icon: Users, match: (p: string) => p.startsWith("/employees") }]
      : []),
  ];

  function logout() {
    startTransition(async () => {
      await authClient.signOut();
      // Полная перезагрузка: в браузере не остаётся данных прошлого пользователя.
      window.location.assign(getPathname({ href: "/login", locale }));
    });
  }

  return (
    <header className="glass sticky top-0 z-40 border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="shrink-0">
          <Brand name={t("common.appName")} className="hidden sm:flex" />
          <Brand name="" className="sm:hidden" />
        </Link>

        <nav className="flex items-center gap-1">
          {links.map(({ href, label, icon: Icon, match }) => {
            const active = match(pathname);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "relative flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-primary shadow-md shadow-primary/30"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon className="size-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-10 gap-2 rounded-full pr-3 pl-1" aria-label={user.name}>
                <Avatar className="size-8">
                  <AvatarFallback className="bg-gradient-to-br from-primary to-brand-2 text-xs font-semibold text-primary-foreground">
                    {initials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-36 truncate text-sm md:inline">{user.name}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="space-y-1">
                <div className="truncate font-medium">{user.name}</div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  @{user.username}
                  <Badge variant={user.role === "admin" ? "default" : "secondary"}>{t(`roles.${user.role}`)}</Badge>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={logout} disabled={pending} variant="destructive">
                <LogOut /> {t("common.logout")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
