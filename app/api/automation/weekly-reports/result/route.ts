// POST /api/automation/weekly-reports/result  { id, status: "sent" | "failed", error? }
// Called by n8n after each email. Only a claimed report can be finished: a second
// result for the same report is 409.
import { NextResponse, type NextRequest } from "next/server";
import { apiError, errors, parseBody } from "@/lib/api";
import { automationGuard } from "@/lib/automation/route-guard";
import { finishWeeklyReport } from "@/lib/automation/weekly-reports";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportResultInput } from "@/lib/validation";
import { log } from "@/lib/log";

export async function POST(request: NextRequest) {
  const refused = automationGuard(request);
  if (refused) return refused;
  const { data, response } = await parseBody(request, reportResultInput);
  if (response) return response;
  try {
    const finished = await finishWeeklyReport(createAdminClient(), data.id, data.status, data.error);
    if (!finished) return apiError(409, "conflict", "This report is not waiting for a result.");
    return NextResponse.json({ ok: true });
  } catch (error) {
    log.error("reports.result_failed", error);
    return errors.server();
  }
}
