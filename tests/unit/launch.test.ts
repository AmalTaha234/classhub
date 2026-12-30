// Launch blockers: the environment, demo mode and the release check.
import { describe, expect, it } from "vitest";
import { demoEnabled } from "@/lib/demo";
import { appEnv } from "@/lib/env";
import { checkRelease } from "@/lib/release-check";

const ready = {
  NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service", GEMINI_API_KEY: "gemini", AUTOMATION_SECRET: "a".repeat(40),
};

describe("appEnv", () => {
  it("knows production from Vercel or from APP_ENV", () => {
    expect(appEnv({ VERCEL_ENV: "production" })).toBe("production");
    expect(appEnv({ APP_ENV: "production" })).toBe("production");
    expect(appEnv({ VERCEL_ENV: "preview" })).toBe("staging");
    expect(appEnv({})).toBe("development");
  });
});

describe("demoEnabled (finding S4)", () => {
  it("is never on in production, even if the variable says so", () => {
    expect(demoEnabled({ NEXT_PUBLIC_DEMO_MODE: "true", VERCEL_ENV: "production" })).toBe(false);
    expect(demoEnabled({ NODE_ENV: "development", APP_ENV: "production" })).toBe(false);
  });
  it("is on in development, and on staging only when asked", () => {
    expect(demoEnabled({ NODE_ENV: "development" })).toBe(true);
    expect(demoEnabled({ NODE_ENV: "production", VERCEL_ENV: "preview", NEXT_PUBLIC_DEMO_MODE: "true" })).toBe(true);
    expect(demoEnabled({ NODE_ENV: "production", VERCEL_ENV: "preview" })).toBe(false);
  });
});

describe("checkRelease", () => {
  const failed = (env: Record<string, string>) => checkRelease(env).filter((c) => !c.ok).map((c) => c.rule);
  it("passes with every secret set for production", () => {
    expect(failed({ ...ready, APP_ENV: "production" })).toEqual([]);
  });
  it("fails on demo mode or a test inbox in production", () => {
    expect(failed({ ...ready, APP_ENV: "production", NEXT_PUBLIC_DEMO_MODE: "true", REPORT_TEST_RECIPIENT: "me@x.com" }))
      .toEqual(["Demo mode is off in production", "Emails go to real parents and students"]);
  });
  it("fails on a missing or short secret, anywhere", () => {
    expect(failed({ ...ready, GEMINI_API_KEY: "", AUTOMATION_SECRET: "short" }))
      .toEqual(["GEMINI_API_KEY is set", "AUTOMATION_SECRET has at least 32 characters"]);
  });
  it("allows demo mode on staging", () => {
    expect(failed({ ...ready, VERCEL_ENV: "preview", NEXT_PUBLIC_DEMO_MODE: "true" })).toEqual([]);
  });
});
