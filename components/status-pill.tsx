// The coloured label for an assignment's status.
import { getTranslations } from "next-intl/server";
import type { AssignmentStatus } from "@/lib/assignments";

const TONES: Record<AssignmentStatus, string> = {
  graded: "bg-teal-soft text-teal-hover",
  submitted: "bg-teal-soft text-teal-hover",
  late: "bg-amber-soft text-amber",
  missed: "bg-rose-soft text-rose",
  "due-soon": "bg-amber-soft text-amber",
  upcoming: "bg-paper text-slate border border-line",
};

export async function StatusPill({ status }: { status: AssignmentStatus }) {
  const t = await getTranslations("status");
  return <span className={`pill ${TONES[status]}`}>{t(status)}</span>;
}
