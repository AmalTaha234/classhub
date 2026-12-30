// Which environment ClassHub runs in. Vercel sets VERCEL_ENV (production, preview,
// development); APP_ENV lets any other host say "production" too.
export type AppEnv = "production" | "staging" | "development";

export function appEnv(env: Record<string, string | undefined> = process.env): AppEnv {
  if (env.APP_ENV === "production" || env.VERCEL_ENV === "production") return "production";
  if (env.APP_ENV === "staging" || env.VERCEL_ENV === "preview") return "staging";
  return "development";
}

export const isProduction = (env: Record<string, string | undefined> = process.env) => appEnv(env) === "production";
