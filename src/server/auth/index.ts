import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { baseAuthOptions } from "./options";

export const auth = betterAuth({
  ...baseAuthOptions,
  plugins: [...baseAuthOptions.plugins, nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
