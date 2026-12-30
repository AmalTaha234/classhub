// Checks the automation key that n8n sends in the x-automation-key header.
// Compared in constant time, so the answer time does not reveal how much of a
// guess was right.
import { timingSafeEqual } from "node:crypto";

export type KeyCheck = "ok" | "missing_secret" | "wrong_key";

export function checkAutomationKey(sent: string | null, secret = process.env.AUTOMATION_SECRET): KeyCheck {
  if (!secret || secret.length < 32) return "missing_secret";
  if (!sent) return "wrong_key";
  const a = Buffer.from(sent);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b) ? "ok" : "wrong_key";
}
