// Assignment reminders on ClassHub's side: tomorrow in Cairo, the email, the claim.
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { reminderDay } from "@/lib/automation/period";
import { buildReminderEmail } from "@/lib/automation/reminder-email";
import { claimReminders } from "@/lib/automation/reminders";

describe("reminderDay", () => {
  it("is tomorrow in Cairo, from midnight to midnight", () => {
    const d = reminderDay(new Date("2027-01-04T15:00:00Z")); // Monday 17:00 in Cairo
    expect(d.day).toBe("2027-01-05");
    expect(d.from.toISOString()).toBe("2027-01-04T22:00:00.000Z");
    expect(d.to.toISOString()).toBe("2027-01-05T22:00:00.000Z");
  });
  it("uses Cairo's date, not UTC's, late in the evening and across the year", () => {
    expect(reminderDay(new Date("2026-12-31T22:30:00Z")).day).toBe("2027-01-02"); // already 1 Jan in Cairo
  });
});

describe("buildReminderEmail", () => {
  const base = { studentName: "Omar Tarek", courseTitle: "Python Basics", assignmentTitle: "Times table with a loop",
    dueAt: "2027-01-05T16:00:00Z", centreName: "Nile Academy" };
  it("writes English for an English student", () => {
    const e = buildReminderEmail({ ...base, locale: "en" });
    expect(e.subject).toBe('Reminder: "Times table with a loop" is due tomorrow');
    expect(e.text).toContain("Hello Omar Tarek,");
    expect(e.html).toContain('dir="ltr"');
  });
  it("writes Arabic, right to left, for an Arabic student", () => {
    const e = buildReminderEmail({ ...base, locale: "ar" });
    expect(e.subject).toContain("تذكير");
    expect(e.html).toContain('dir="rtl"');
  });
  it("escapes names from the database", () => {
    const e = buildReminderEmail({ ...base, assignmentTitle: "<script>x</script>", locale: "en" });
    expect(e.html).not.toContain("<script>");
    expect(e.html).toContain("&lt;script&gt;");
  });
});

describe("claimReminders", () => {
  const row = { log_id: "r1", student_email: "omar@classhub.test", student_name: "Omar Tarek", student_locale: "en",
    centre_name: "Nile Academy", course_title: "Python Basics", assignment_title: "Times table with a loop", due_at: "2027-01-05T16:00:00Z" };
  it("claims tomorrow and sends to the test inbox while testing", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: [row], error: null });
    const out = await claimReminders({ rpc } as unknown as SupabaseClient, new Date("2027-01-04T15:00:00Z"), "me@example.com");
    expect(rpc).toHaveBeenCalledWith("claim_assignment_reminders", expect.objectContaining({ p_day: "2027-01-05" }));
    expect(out.count).toBe(1);
    expect(out.reports[0].to).toBe("me@example.com");
    expect(out.reports[0].subject).toMatch(/^\[Test, for omar@classhub\.test\]/);
  });
  it("sends to the student when there is no test inbox", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: [row], error: null });
    const out = await claimReminders({ rpc } as unknown as SupabaseClient, new Date(), "");
    expect(out.reports[0].to).toBe("omar@classhub.test");
  });
});
