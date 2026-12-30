// POST /api/automation/reminders/claim  (called by n8n, header x-automation-key)
// Claims tomorrow's assignment reminders that were not sent yet, and returns one ready
// email per reminder: { day, count, reports: [{ id, to, subject, text, html }] }.
// Results go to POST /api/automation/weekly-reports/result, like the weekly report.
import { NextResponse, type NextRequest } from "next/server";
import { errors } from "@/lib/api";
import { automationGuard } from "@/lib/automation/route-guard";
import { claimReminders } from "@/lib/automation/reminders";
import { createAdminClient } from "@/lib/supabase/admin";
import { log } from "@/lib/log";

export async function POST(request: NextRequest) {
  const refused = automationGuard(request);
  if (refused) return refused;
  try {
    const result = await claimReminders(createAdminClient());
    log.info("reminders.claimed", { count: result.count });
    return NextResponse.json(result);
  } catch (error) {
    log.error("reminders.claim_failed", error);
    return errors.server();
  }
}
