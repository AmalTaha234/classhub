// Structured logs: one JSON line, with the event and the error message only.
import { afterEach, describe, expect, it, vi } from "vitest";
import { log } from "@/lib/log";

afterEach(() => vi.restoreAllMocks());

describe("log", () => {
  it("writes one JSON line with the event, the level and the fields", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    log.info("reports.claimed", { count: 2 });
    const line = JSON.parse(spy.mock.calls[0][0] as string);
    expect(line).toMatchObject({ level: "info", event: "reports.claimed", count: 2 });
  });
  it("keeps only an error's message", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    log.error("tutor.failed", new Error("Gemini timed out"), { course: "c1" });
    expect(JSON.parse(spy.mock.calls[0][0] as string)).toMatchObject({ level: "error", event: "tutor.failed", message: "Gemini timed out", course: "c1" });
  });
});
