import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { routing } from "./routing";

export default getRequestConfig(async ({ locale: requested }) => {
  // Язык берём из сегмента /[locale]. В Server Actions и Route Handlers
  // root-params недоступны — там используется язык по умолчанию.
  let candidate = requested;
  if (!candidate) {
    try {
      candidate = await rootLocale();
    } catch {
      candidate = undefined;
    }
  }
  const locale = hasLocale(routing.locales, candidate)
    ? candidate
    : routing.defaultLocale;

  return {
    locale,
    timeZone: "Asia/Tashkent",
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
