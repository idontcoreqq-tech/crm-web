import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { EmployeeStatus } from "@/server/db/schema";

const styles: Record<EmployeeStatus, string> = {
  in_office: "bg-success/15 text-success ring-success/30",
  out_of_office: "bg-warning/20 text-amber-700 ring-warning/40 dark:text-warning",
  off_work: "bg-muted text-muted-foreground ring-border",
};

const dots: Record<EmployeeStatus, string> = {
  in_office: "bg-success animate-pulse",
  out_of_office: "bg-warning",
  off_work: "bg-muted-foreground/50",
};

export function StatusBadge({ status, className }: { status: EmployeeStatus; className?: string }) {
  const t = useTranslations("status");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        styles[status],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", dots[status])} />
      {t(status)}
    </span>
  );
}
