// Builds one assignment reminder email, in the student's language. Pure function,
// like the weekly report: everything from the database is escaped for HTML.
import type { ReportEmail } from "./report-email";

const WORDS = {
  en: {
    subject: (a: string) => `Reminder: "${a}" is due tomorrow`,
    hello: (s: string) => `Hello ${s},`,
    body: (a: string, c: string, when: string) => `Your assignment "${a}" in ${c} is due ${when}, and you have not handed it in yet.`,
    tip: "Open the assignment in ClassHub to hand it in. Good luck!",
    footer: "This is an automatic reminder from ClassHub. All data in this project is fictional.",
  },
  ar: {
    subject: (a: string) => `تذكير: موعد تسليم "${a}" غدًا`,
    hello: (s: string) => `مرحبًا ${s}،`,
    body: (a: string, c: string, when: string) => `موعد تسليم واجب "${a}" في ${c} هو ${when}، ولم تسلّمه بعد.`,
    tip: "افتح الواجب في ClassHub لتسليمه. بالتوفيق!",
    footer: "هذا تذكير تلقائي من ClassHub. كل البيانات في هذا المشروع خيالية.",
  },
};

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function buildReminderEmail(input: {
  studentName: string; courseTitle: string; assignmentTitle: string; dueAt: string; locale: string; centreName: string;
}): ReportEmail {
  const lang = input.locale === "ar" ? "ar" : "en";
  const w = WORDS[lang];
  const when = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", {
    weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Cairo",
  }).format(new Date(input.dueAt));
  const lines = [w.hello(input.studentName), w.body(input.assignmentTitle, input.courseTitle, when), w.tip];
  const dir = lang === "ar" ? "rtl" : "ltr";
  return {
    subject: w.subject(input.assignmentTitle),
    text: [...lines.flatMap((l) => [l, ""]), `${input.centreName} · ${w.footer}`].join("\n"),
    html: `<div dir="${dir}" lang="${lang}" style="font-family:Arial,sans-serif;line-height:1.6;color:#10212b">
${lines.map((l) => `<p>${escape(l)}</p>`).join("\n")}
<p style="font-size:12px;color:#4b5b63">${escape(`${input.centreName} · ${w.footer}`)}</p>
</div>`,
  };
}
