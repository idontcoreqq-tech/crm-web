"use client";

import { Eye, EyeOff, Loader2, LogIn, MapPin, Users } from "lucide-react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent, type PointerEvent } from "react";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";

/** Слой параллакса: чем больше depth, тем сильнее сдвиг за курсором. */
function Layer({
  x,
  y,
  depth,
  className,
  children,
}: {
  x: MotionValue<number>;
  y: MotionValue<number>;
  depth: number;
  className?: string;
  children: React.ReactNode;
}) {
  const tx = useTransform(x, (v) => v * depth);
  const ty = useTransform(y, (v) => v * depth);
  return (
    <motion.div style={{ x: tx, y: ty }} className={className}>
      {children}
    </motion.div>
  );
}

const SEATS = [
  [0, 0, "in"], [1, 0, "in"], [2, 0, "out"],
  [0, 1, "off"], [1, 1, "in"], [2, 1, "in"],
] as const;

function Hero() {
  const t = useTranslations();
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 80, damping: 18 });
  const y = useSpring(my, { stiffness: 80, damping: 18 });

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width - 0.5) * 40);
    my.set(((e.clientY - r.top) / r.height - 0.5) * 40);
  }

  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className="relative hidden overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/90 via-primary to-brand-2 p-10 text-primary-foreground shadow-2xl shadow-primary/20 lg:flex lg:flex-col lg:justify-end"
    >
      {/* Сетка-«план офиса» на заднем плане */}
      <Layer x={x} y={y} depth={0.3} className="absolute inset-0 opacity-20">
        <div className="size-full bg-[linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] bg-[size:40px_40px]" />
      </Layer>

      {/* Мини-план с местами */}
      <Layer x={x} y={y} depth={0.8} className="absolute top-14 left-10">
        <div className="glass rounded-2xl border border-white/30 p-4 text-foreground shadow-xl">
          <div className="grid grid-cols-3 gap-2">
            {SEATS.map(([cx, cy, s]) => (
              <motion.span
                key={`${cx}-${cy}`}
                initial={reduce ? false : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3 + (cx + cy * 3) * 0.08, type: "spring" }}
                className={
                  "grid h-8 w-12 place-items-center rounded-md text-[10px] font-semibold " +
                  (s === "in"
                    ? "bg-success/80 text-white"
                    : s === "out"
                      ? "bg-warning/80 text-black"
                      : "bg-muted text-muted-foreground")
                }
              >
                A-0{cx + cy * 3 + 1}
              </motion.span>
            ))}
          </div>
        </div>
      </Layer>

      {/* Плавающие чипы статусов */}
      <Layer x={x} y={y} depth={1.6} className="absolute top-24 right-12">
        <motion.div
          animate={reduce ? undefined : { y: [0, -8, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="glass flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-medium text-foreground shadow-lg"
        >
          <span className="size-2 animate-pulse rounded-full bg-success" />
          {t("status.in_office")}
        </motion.div>
      </Layer>
      <Layer x={x} y={y} depth={2.2} className="absolute top-56 right-24">
        <motion.div
          animate={reduce ? undefined : { y: [0, 10, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="glass flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-medium text-foreground shadow-lg"
        >
          <MapPin className="size-4 text-warning" />
          {t("status.out_of_office")}
        </motion.div>
      </Layer>

      <div className="relative space-y-3">
        <Users className="size-8 opacity-80" />
        <h2 className="font-heading text-3xl leading-tight font-semibold text-balance">
          {t("login.heroTitle")}
        </h2>
        <p className="max-w-sm text-primary-foreground/80">{t("login.heroText")}</p>
      </div>
    </div>
  );
}

export function LoginView() {
  const t = useTranslations();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    setSubmitting(true);
    const { error: authError } = await authClient.signIn.username({
      username: String(form.get("username") ?? "").trim().toLowerCase(),
      password: String(form.get("password") ?? ""),
    });
    setSubmitting(false);
    if (authError) {
      setError(authError.status === 403 ? t("login.blocked") : t("login.invalid"));
      return;
    }
    startTransition(() => {
      router.replace("/");
      router.refresh();
    });
  }

  const busy = submitting || pending;

  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-6xl gap-8 p-4 sm:p-8 lg:grid-cols-2">
      <Hero />

      <div className="flex flex-col">
        <header className="flex items-center justify-between">
          <Brand name={t("common.appName")} />
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center py-10">
          <motion.form
            onSubmit={onSubmit}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
            className="glass w-full max-w-sm space-y-6 rounded-3xl border p-8 shadow-xl"
          >
            <div className="space-y-2">
              <h1 className="font-heading text-2xl font-semibold">{t("login.title")}</h1>
              <p className="text-sm text-muted-foreground">{t("login.subtitle")}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">{t("login.username")}</Label>
              <Input
                id="username"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={t("login.usernamePlaceholder")}
                required
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t("login.password")}</Label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className="h-11 pr-11"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute top-1/2 right-1.5 -translate-y-1/2"
                  aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </div>

            {error && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: [0, -6, 6, -3, 0] }}
                transition={{ duration: 0.4 }}
                className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </motion.p>
            )}

            <Button type="submit" size="lg" className="h-11 w-full text-base" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <LogIn />}
              {busy ? t("login.submitting") : t("login.submit")}
            </Button>
          </motion.form>
        </div>
      </div>
    </div>
  );
}
