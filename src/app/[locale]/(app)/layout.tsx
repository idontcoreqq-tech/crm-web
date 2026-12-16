import { Suspense, ViewTransition } from "react";
import { AppHeader } from "@/components/app-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/dal";

/**
 * Все страницы ниже зависят от сессии пользователя и не могут быть
 * предзагружены заранее — разрешаем им ждать сервер (Cache Components).
 */
export const instant = false;

/** Каркас для вошедших пользователей. Сессия читается внутри Suspense. */
export default function AppLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}

async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <AppHeader user={{ name: user.name, username: user.username, role: user.role }} />
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <ViewTransition default="page">{children}</ViewTransition>
      </main>
    </>
  );
}

function ShellSkeleton() {
  return (
    <>
      <div className="glass sticky top-0 h-16 border-b" />
      <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-40 w-full" />
      </main>
    </>
  );
}
