import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 font-heading font-semibold tracking-tight", className)}>
      <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand-2 text-primary-foreground shadow-lg shadow-primary/30">
        <Building2 className="size-4" />
      </span>
      {name}
    </span>
  );
}
