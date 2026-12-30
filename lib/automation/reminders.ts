// Assignment reminders, on ClassHub's side. Like the weekly report: the route checks
// the automation key first, then this claims tomorrow's reminders with the service role.
// Results go through finishWeeklyReport (the same log, the same function).
import type { SupabaseClient } from "@supabase/supabase-js";
import { reminderDay } from "./period";
import { buildReminderEmail } from "./reminder-email";
import type { OutgoingReport } from "./weekly-reports";

type ReminderRow = {
  log_id: string; student_email: string; student_name: string; student_locale: string;
  centre_name: string; course_title: string; assignment_title: string; due_at: string;
};

export async function claimReminders(admin: SupabaseClient, now = new Date(), testRecipient = process.env.REPORT_TEST_RECIPIENT) {
  const day = reminderDay(now);
  const { data, error } = await admin.rpc("claim_assignment_reminders", {
    p_day: day.day, p_from: day.from.toISOString(), p_to: day.to.toISOString(),
  });
  if (error) throw new Error(error.message);

  const reports: OutgoingReport[] = ((data ?? []) as ReminderRow[]).map((row) => {
    const email = buildReminderEmail({
      studentName: row.student_name, courseTitle: row.course_title, assignmentTitle: row.assignment_title,
      dueAt: row.due_at, locale: row.student_locale, centreName: row.centre_name,
    });
    return testRecipient
      ? { id: row.log_id, to: testRecipient, ...email, subject: `[Test, for ${row.student_email}] ${email.subject}` }
      : { id: row.log_id, to: row.student_email, ...email };
  });
  return { day: day.day, count: reports.length, reports };
}
