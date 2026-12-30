// The weekly parent report on ClassHub's side: the key, the week, the email and the claim.
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { checkAutomationKey } from "@/lib/automation/key";
import { reportWeek } from "@/lib/automation/period";
import { buildReportEmail } from "@/lib/automation/report-email";
import { claimWeeklyReports, finishWeeklyReport } from "@/lib/automation/weekly-reports";

const SECRET = "s".repeat(40);

describe("checkAutomationKey", () => {
  it("accepts only the exact key", () => {
    expect(checkAutomationKey(SECRET, SECRET)).toBe("ok");
    expect(checkAutomationKey("s".repeat(39), SECRET)).toBe("wrong_key");
    expect(checkAutomationKey(null, SECRET)).toBe("wrong_key");
  });
  it("refuses everything when the server has no long secret", () => {
    expect(checkAutomationKey("short", "short")).toBe("missing_secret");
    expect(checkAutomationKey("x", undefined)).toBe("missing_secret");
  });
});

describe("reportWeek", () => {
  it("on Sunday evening reports the week that is ending (Monday to Monday, Cairo)", () => {
    const w = reportWeek(new Date("2027-01-10T16:00:00Z")); // Sunday 18:00 in Cairo
    expect(w.period).toBe("2027-W01");
    expect(w.from.toISOString()).toBe("2027-01-03T22:00:00.000Z"); // Monday 4 Jan, 00:00 Cairo
    expect(w.to.toISOString()).toBe("2027-01-10T22:00:00.000Z");
  });
  it("on another day reports the last full week, across the new year", () => {
    expect(reportWeek(new Date("2027-01-06T09:00:00Z")).period).toBe("2026-W53");
    expect(reportWeek(new Date("2026-01-07T09:00:00Z")).period).toBe("2026-W01");
  });
});

const report = {
  handed_in: [{ course: "Python Basics", assignment: "Variables check", grade: 85 }],
  missed: [],
  due_next: [{ course: "Python Basics", assignment: "Times table <loop>", due_at: "2027-01-12T10:00:00Z" }],
};

describe("buildReportEmail", () => {
  it("writes the report in English with every section", () => {
    const e = buildReportEmail({ parentName: "Mona Tarek", studentName: "Omar Tarek", centreName: "Nile Academy", locale: "en", period: "2027-W01", report });
    expect(e.subject).toBe("Omar Tarek's week at Nile Academy");
    expect(e.text).toContain("Python Basics: Variables check · grade 85/100");
    expect(e.text).toContain("Missed\nNothing this week.");
    expect(e.html).toContain("Times table &lt;loop&gt;"); // escaped
    expect(e.html).not.toContain("<loop>");
  });
  it("writes it in Arabic, right to left, for an Arabic-speaking parent", () => {
    const e = buildReportEmail({ parentName: "منى", studentName: "عمر", centreName: "Nile Academy", locale: "ar", period: "2027-W01", report });
    expect(e.subject).toBe("أسبوع عمر في Nile Academy");
    expect(e.html).toContain('dir="rtl"');
  });
});

const row = { log_id: "log-1", parent_email: "mona@classhub.test", parent_name: "Mona Tarek", parent_locale: "en",
  student_name: "Omar Tarek", centre_name: "Nile Academy", report };

describe("claimWeeklyReports", () => {
  it("claims the week and returns one ready email per report", async () => {
    const rpc = vi.fn(async () => ({ data: [row], error: null }));
    const out = await claimWeeklyReports({ rpc } as unknown as SupabaseClient, new Date("2027-01-10T16:00:00Z"), undefined);
    expect(rpc).toHaveBeenCalledWith("claim_weekly_reports", expect.objectContaining({ p_period: "2027-W01" }));
    expect(out).toMatchObject({ period: "2027-W01", count: 1, reports: [{ id: "log-1", to: "mona@classhub.test" }] });
  });
  it("sends every email to the test inbox when REPORT_TEST_RECIPIENT is set", async () => {
    const rpc = vi.fn(async () => ({ data: [row], error: null }));
    const out = await claimWeeklyReports({ rpc } as unknown as SupabaseClient, new Date("2027-01-10T16:00:00Z"), "me@example.com");
    expect(out.reports[0].to).toBe("me@example.com");
    expect(out.reports[0].subject).toMatch(/^\[Test, for mona@classhub.test\]/);
  });
});

describe("finishWeeklyReport", () => {
  it("is false when the report was not waiting for a result", async () => {
    const rpc = vi.fn(async () => ({ data: false, error: null }));
    expect(await finishWeeklyReport({ rpc } as unknown as SupabaseClient, "log-1", "sent")).toBe(false);
  });
});
