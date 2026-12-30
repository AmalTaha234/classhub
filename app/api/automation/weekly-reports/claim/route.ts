// POST /api/automation/weekly-reports/claim  (called by n8n, header x-automation-key)
// Claims the week's parent reports that were not sent yet, and returns one ready
// email per report: { period, count, reports: [{ id, to, subject, text, html }] }.
// Calling it again for the same week returns no reports.
import { NextResponse, type NextRequest } from "next/server";
import { errors } from "@/lib/api";
import { automationGuard } from "@/lib/automation/route-guard";
import { claimWeeklyReports } from "@/lib/automation/weekly-reports";
import { createAdminClient } from "@/lib/supabase/admin";
import { log } from "@/lib/log";

export async function POST(request: NextRequest) {
  const refused = automationGuard(request);
  if (refused) return refused;
  try {
    const result = await claimWeeklyReports(createAdminClient());
    log.info("reports.claimed", { count: result.count });
    return NextResponse.json(result);
  } catch (error) {
    log.error("reports.claim_failed", error);
    return errors.server();
  }
}
