import { getSessionCookie } from "better-auth/cookies";
import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

/**
 * 1) Язык в адресе (/ru, /uz).
 * 2) Быстрая проверка: нет cookie сессии — на страницу входа.
 *    Настоящая проверка прав — на сервере (src/server/dal.ts).
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const match = pathname.match(/^\/(ru|uz)(\/.*)?$/);

  if (match) {
    const rest = match[2] ?? "/";
    const isLogin = rest === "/login";
    if (!isLogin && !getSessionCookie(request)) {
      const url = request.nextUrl.clone();
      url.pathname = `/${match[1]}/login`;
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return intl(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
