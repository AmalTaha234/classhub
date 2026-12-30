// Structured logs: one JSON line per event, so Vercel's logs can be searched and filtered
// (e.g. event:"tutor.failed"). Never log keys, passwords, questions, answers or emails:
// only ids, counts and error messages (docs/operations/runbook.md).
type Level = "info" | "warn" | "error";
type Fields = Record<string, string | number | boolean | null | undefined>;

function write(level: Level, event: string, fields: Fields = {}) {
  const line = JSON.stringify({ level, event, time: new Date().toISOString(), env: process.env.VERCEL_ENV ?? process.env.APP_ENV ?? "local", ...fields });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const log = {
  info: (event: string, fields?: Fields) => write("info", event, fields),
  warn: (event: string, fields?: Fields) => write("warn", event, fields),
  error: (event: string, error: unknown, fields?: Fields) =>
    write("error", event, { ...fields, message: error instanceof Error ? error.message : String(error) }),
};
