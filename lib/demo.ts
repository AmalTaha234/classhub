// One-click demo accounts on the sign-in page, so a tester can try each role.
// Shown in development, or on staging when NEXT_PUBLIC_DEMO_MODE=true. NEVER in
// production, whatever the variable says (finding S4): the password is public.
import { isProduction } from "./env";

export const DEMO_PASSWORD = "classhub-demo-2026";
export const DEMO_ACCOUNTS = [
  { email: "salma@classhub.test", label: "Salma · teacher, Nile Academy" },
  { email: "omar@classhub.test", label: "Omar · student, Nile Academy" },
  { email: "laila@classhub.test", label: "Laila · student, Nile Academy" },
  { email: "hoda@classhub.test", label: "Hoda · admin, Nile Academy" },
  { email: "youssef@classhub.test", label: "Youssef · student, Delta Learning" },
];

export const demoEnabled = (env: Record<string, string | undefined> = process.env) =>
  !isProduction(env) && (env.NODE_ENV === "development" || env.NEXT_PUBLIC_DEMO_MODE === "true");
