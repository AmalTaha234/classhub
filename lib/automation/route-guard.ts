// Shared by the automation routes: the key check, as a ready error response.
import "server-only";
import type { NextRequest } from "next/server";
import { apiError } from "../api";
import { checkAutomationKey } from "./key";

export function automationGuard(request: NextRequest) {
  const result = checkAutomationKey(request.headers.get("x-automation-key"));
  if (result === "missing_secret") return apiError(503, "server_error", "Automation is not set up on this server.");
  if (result === "wrong_key") return apiError(401, "unauthorized", "A valid automation key is required.");
  return null;
}
