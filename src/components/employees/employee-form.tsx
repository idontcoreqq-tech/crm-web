"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2, Save, UserPlus } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useTransition, ViewTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link, useRouter } from "@/i18n/navigation";
import { initials } from "@/lib/format";
import {
  type ActionResult,
  type CreateEmployeeInput,
  type EmployeeField,
  NO_WORKPLACE,
  createEmployeeSchema,
  updateEmployeeSchema,
} from "@/lib/validation/employee";
import { createEmployee, updateEmployee } from "@/server/actions/employees";
import type { WorkplaceOption } from "@/server/employees";

type Props = {
  workplaces: WorkplaceOption[];
} & (
  | { mode: "create" }
  | {
      mode: "edit";
      employeeId: string;
      isSelf: boolean;
      defaults: Omit<CreateEmployeeInput, "password">;
    }
);

export function EmployeeForm(props: Props) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = props.mode === "edit";

  const form = useForm<CreateEmployeeInput>({
    resolver: zodResolver(isEdit ? updateEmployeeSchema : createEmployeeSchema) as never,
    defaultValues: isEdit
      ? { ...props.defaults, password: "" }
      : { fullName: "", position: "", username: "", password: "", role: "employee", workplaceId: NO_WORKPLACE },
  });
  const { register, control, handleSubmit, setError, formState } = form;
  const errors = formState.errors;
  const fullName = useWatch({ control, name: "fullName" });

  const err = (field: EmployeeField) => {
    const code = errors[field]?.message;
    return code ? t(`errors.${code}` as "errors.generic") : null;
  };

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result: ActionResult = isEdit
        ? await updateEmployee(props.employeeId, values)
        : await createEmployee(values);

      if (!result.ok) {
        for (const [field, code] of Object.entries(result.fieldErrors ?? {})) {
          setError(field as EmployeeField, { message: code }, { shouldFocus: true });
        }
        if (result.error) toast.error(t(`errors.${result.error}`));
        return;
      }
      toast.success(isEdit ? t("employees.updated") : t("employees.created"));
      router.push("/employees");
      router.refresh();
    });
  });

  const zones = Array.from(new Set(props.workplaces.map((w) => w.zone)));
  const ownId = isEdit ? props.employeeId : null;

  return (
    <form onSubmit={onSubmit} noValidate className="glass space-y-8 rounded-3xl border p-6 shadow-xl sm:p-8">
      <div className="flex items-center gap-4">
        <ViewTransition name={ownId ? `employee-avatar-${ownId}` : "employee-avatar-new"} share="morph">
          <Avatar className="size-16">
            <AvatarFallback className="bg-gradient-to-br from-primary to-brand-2 text-lg font-semibold text-primary-foreground">
              {initials(fullName || "?") || "?"}
            </AvatarFallback>
          </Avatar>
        </ViewTransition>
        <div className="min-w-0">
          <motion.div key={fullName} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="truncate font-heading text-xl font-semibold">
            {fullName || t("employees.newTitle")}
          </motion.div>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="fullName" label={t("employees.fullName")} error={err("fullName")}>
          <Input id="fullName" placeholder={t("employees.fullNamePlaceholder")} aria-invalid={!!errors.fullName} {...register("fullName")} />
        </Field>

        <Field id="position" label={t("employees.position")} error={err("position")}>
          <Input id="position" placeholder={t("employees.positionPlaceholder")} aria-invalid={!!errors.position} {...register("position")} />
        </Field>

        <Field id="username" label={t("employees.username")} error={err("username")} hint={t("employees.usernameHint")}>
          <Input
            id="username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="font-mono"
            aria-invalid={!!errors.username}
            {...register("username")}
          />
        </Field>

        <Field
          id="password"
          label={isEdit ? t("employees.newPassword") : t("employees.password")}
          error={err("password")}
          hint={isEdit ? t("employees.newPasswordHint") : t("employees.passwordHint")}
        >
          <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
        </Field>

        <Field id="workplaceId" label={t("employees.workplace")} error={err("workplaceId")}>
          <Controller
            control={control}
            name="workplaceId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="workplaceId" className="w-full" aria-invalid={!!errors.workplaceId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_WORKPLACE}>{t("employees.noWorkplace")}</SelectItem>
                  {zones.map((zone) => (
                    <SelectGroup key={zone}>
                      <SelectLabel>{t(`zones.${zone}` as "zones.dev")}</SelectLabel>
                      {props.workplaces
                        .filter((w) => w.zone === zone)
                        .map((w) => {
                          const takenByOther = w.occupantId !== null && w.occupantId !== ownId;
                          return (
                            <SelectItem key={w.id} value={w.id} disabled={takenByOther}>
                              {w.code}
                              {takenByOther && (
                                <span className="text-muted-foreground">
                                  {" "}
                                  — {t("employees.placeTakenBy", { name: w.occupantName ?? "" })}
                                </span>
                              )}
                            </SelectItem>
                          );
                        })}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field id="role" label={t("employees.role")} error={err("role")}>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={isEdit && props.isSelf}>
                <SelectTrigger id="role" className="w-full" aria-invalid={!!errors.role}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">{t("roles.employee")}</SelectItem>
                  <SelectItem value="admin">{t("roles.admin")}</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </Field>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button asChild variant="ghost">
          <Link href="/employees">
            <ArrowLeft /> {t("common.back")}
          </Link>
        </Button>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : isEdit ? <Save /> : <UserPlus />}
          {isEdit ? t("common.save") : t("employees.create")}
        </Button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error: string | null;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} role="alert" className="text-sm text-destructive">
          {error}
        </motion.p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
