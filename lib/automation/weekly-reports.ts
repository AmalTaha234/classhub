// The weekly parent report, on ClassHub's side. n8n calls the two API routes;
// these functions do the work with the service role client, AFTER the route has
// checked the automation key. The database functions are the only way in.
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildReportEmail, type ReportData } from "./report-email";
import { reportWeek } from "./period";

type ClaimRow = {
  log_id: string; parent_email: string; parent_name: string; parent_locale: string;
  student_name: string; centre_name: string; report: ReportData;
};

export type OutgoingReport = { id: string; to: string; subject: string; text: string; html: string };

export async function claimWeeklyReports(admin: SupabaseClient, now = new Date(), testRecipient = process.env.REPORT_TEST_RECIPIENT) {
  const week = reportWeek(now);
  const { data, error } = await admin.rpc("claim_weekly_reports", {
    p_period: week.period, p_from: week.from.toISOString(), p_to: week.to.toISOString(),
  });
  if (error) throw new Error(error.message);

  const reports: OutgoingReport[] = ((data ?? []) as ClaimRow[]).map((row) => {
    const email = buildReportEmail({
      parentName: row.parent_name, studentName: row.student_name, centreName: row.centre_name,
      locale: row.parent_locale, period: week.period, report: row.report,
    });
    // While testing, every email goes to one real inbox instead of the fictional parents.
    return testRecipient
      ? { id: row.log_id, to: testRecipient, ...email, subject: `[Test, for ${row.parent_email}] ${email.subject}` }
      : { id: row.log_id, to: row.parent_email, ...email };
  });
  return { period: week.period, count: reports.length, reports };
}

export async function finishWeeklyReport(admin: SupabaseClient, id: string, status: "sent" | "failed", error?: string) {
  const { data, error: dbError } = await admin.rpc("finish_weekly_report", { p_log_id: id, p_status: status, p_error: error ?? null });
  if (dbError) throw new Error(dbError.message);
  return data === true;
}
