// Builds one weekly report email, in the parent's language. Pure function: easy
// to read, test and change. Everything from the database is escaped for HTML.
export type ReportItem = { course: string; assignment: string; grade?: number | null; due_at?: string };
export type ReportData = { handed_in: ReportItem[]; missed: ReportItem[]; due_next: ReportItem[] };
export type ReportEmail = { subject: string; text: string; html: string };

const WORDS = {
  en: {
    subject: (child: string, centre: string) => `${child}'s week at ${centre}`,
    hello: (parent: string) => `Hello ${parent},`,
    intro: (child: string, period: string) => `Here is ${child}'s week (${period}).`,
    handedIn: "Handed in", missed: "Missed", dueNext: "Due next week",
    none: "Nothing this week.", grade: (g: number) => `grade ${g}/100`, due: "due",
    footer: "This is an automatic weekly report from ClassHub. All data in this project is fictional.",
  },
  ar: {
    subject: (child: string, centre: string) => `أسبوع ${child} في ${centre}`,
    hello: (parent: string) => `مرحبًا ${parent}،`,
    intro: (child: string, period: string) => `هذا ملخص أسبوع ${child} (${period}).`,
    handedIn: "تم تسليمه", missed: "لم يُسلَّم", dueNext: "مطلوب الأسبوع القادم",
    none: "لا شيء هذا الأسبوع.", grade: (g: number) => `الدرجة ${g}/100`, due: "موعد التسليم",
    footer: "هذا تقرير أسبوعي تلقائي من ClassHub. كل البيانات في هذا المشروع خيالية.",
  },
};

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function buildReportEmail(input: {
  parentName: string; studentName: string; centreName: string; locale: string; period: string; report: ReportData;
}): ReportEmail {
  const lang = input.locale === "ar" ? "ar" : "en";
  const w = WORDS[lang];
  const dateFmt = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Cairo" });
  const line = (i: ReportItem) => [
    `${i.course}: ${i.assignment}`,
    i.grade != null ? w.grade(i.grade) : "",
    i.due_at ? `${w.due} ${dateFmt.format(new Date(i.due_at))}` : "",
  ].filter(Boolean).join(" · ");
  const sections: [string, ReportItem[]][] = [[w.handedIn, input.report.handed_in], [w.missed, input.report.missed], [w.dueNext, input.report.due_next]];

  const text = [
    w.hello(input.parentName), "", w.intro(input.studentName, input.period), "",
    ...sections.flatMap(([title, items]) => [title, ...(items.length ? items.map((i) => `- ${line(i)}`) : [w.none]), ""]),
    w.footer,
  ].join("\n");

  const dir = lang === "ar" ? "rtl" : "ltr";
  const html = `<div dir="${dir}" lang="${lang}" style="font-family:Arial,sans-serif;line-height:1.6;color:#10212b">
<p>${escape(w.hello(input.parentName))}</p>
<p>${escape(w.intro(input.studentName, input.period))}</p>
${sections.map(([title, items]) => `<h3 style="color:#0f766e;margin-bottom:4px">${escape(title)}</h3>
${items.length ? `<ul>${items.map((i) => `<li>${escape(line(i))}</li>`).join("")}</ul>` : `<p>${escape(w.none)}</p>`}`).join("\n")}
<p style="font-size:12px;color:#4b5b63">${escape(w.footer)}</p>
</div>`;

  return { subject: w.subject(input.studentName, input.centreName), text, html };
}
