"use client";

import { Pencil, Search } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useDeferredValue, useMemo, useState, ViewTransition } from "react";
import { StatusBadge } from "@/components/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { initials } from "@/lib/format";
import type { EmployeeRow } from "@/server/employees";

export function EmployeesTable({ rows, currentUserId }: { rows: EmployeeRow[]; currentUserId: string }) {
  const t = useTranslations();
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.fullName, r.position, r.username, r.workplaceCode ?? ""].some((v) => v.toLowerCase().includes(q)),
    );
  }, [rows, deferred]);

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("employees.search")}
          aria-label={t("employees.search")}
          className="h-10 pl-9"
        />
      </div>

      <div className="glass overflow-hidden rounded-2xl border">
        <div className="hidden grid-cols-[2fr_1.4fr_1fr_0.8fr_1fr_auto] gap-4 border-b px-5 py-3 text-xs font-medium text-muted-foreground md:grid">
          <span>{t("employees.colName")}</span>
          <span>{t("employees.colPosition")}</span>
          <span>{t("employees.colUsername")}</span>
          <span>{t("employees.colWorkplace")}</span>
          <span>{t("employees.colStatus")}</span>
          <span className="sr-only">{t("employees.edit")}</span>
        </div>

        <ul>
          <AnimatePresence initial={!reduce} mode="popLayout">
            {filtered.map((row, i) => (
              <motion.li
                key={row.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b px-5 py-4 transition-colors last:border-b-0 hover:bg-primary/5 md:grid-cols-[2fr_1.4fr_1fr_0.8fr_1fr_auto]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <ViewTransition name={`employee-avatar-${row.id}`} share="morph">
                    <Avatar className="size-10">
                      <AvatarFallback className="bg-gradient-to-br from-primary/80 to-brand-2/80 text-sm font-semibold text-primary-foreground">
                        {initials(row.fullName)}
                      </AvatarFallback>
                    </Avatar>
                  </ViewTransition>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-medium">
                      <span className="truncate">{row.fullName}</span>
                      {row.role === "admin" && <Badge>{t("roles.admin")}</Badge>}
                    </div>
                    {row.userId === currentUserId && (
                      <div className="text-xs text-muted-foreground">{t("employees.you")}</div>
                    )}
                    <div className="truncate text-sm text-muted-foreground md:hidden">
                      {row.position} · @{row.username}
                    </div>
                  </div>
                </div>
                <span className="hidden truncate text-sm md:block">{row.position}</span>
                <span className="hidden truncate font-mono text-sm text-muted-foreground md:block">@{row.username}</span>
                <span className="hidden text-sm md:block">
                  {row.workplaceCode ? <Badge variant="outline">{row.workplaceCode}</Badge> : "—"}
                </span>
                <span className="hidden md:block">
                  <StatusBadge status={row.status} />
                </span>
                <Button asChild variant="ghost" size="icon" aria-label={`${t("employees.edit")}: ${row.fullName}`}>
                  <Link href={`/employees/${row.id}`}>
                    <Pencil />
                  </Link>
                </Button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {filtered.length === 0 && <p className="px-5 py-10 text-center text-muted-foreground">{t("employees.empty")}</p>}
      </div>
    </div>
  );
}
