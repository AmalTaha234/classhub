// Home: a short welcome when signed out; "My courses" when signed in.
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowIcon, BookIcon, PinIcon, SparkIcon, TaskIcon, UserIcon } from "@/components/icons";
import { EmptyState } from "@/components/states";
import { getCurrentUser } from "@/lib/auth";
import { getMyCourses } from "@/lib/data/courses";

export default async function HomePage() {
  const [t, user] = await Promise.all([getTranslations("home"), getCurrentUser()]);

  if (!user) {
    const features = [
      { icon: BookIcon, title: t("featureLessons"), body: t("featureLessonsBody") },
      { icon: TaskIcon, title: t("featureAssignments"), body: t("featureAssignmentsBody") },
      { icon: SparkIcon, title: t("featureTutor"), body: t("featureTutorBody") },
    ];
    return (
      <div className="space-y-10">
        <section className="banner rounded-3xl px-6 py-14 sm:px-12 sm:py-20">
          <div className="relative z-10 max-w-2xl">
            <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">{t("heroTitle")}</h1>
            <p className="mt-4 text-lg text-white/85">{t("heroBody")}</p>
            <Link href="/sign-in" className="btn mt-8 bg-white px-6 text-teal-deep hover:bg-mint">
              {t("heroAction")} <ArrowIcon />
            </Link>
          </div>
        </section>
        <ul className="grid gap-4 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <li key={title} className="card p-6">
              <span className="grid size-11 place-items-center rounded-xl bg-teal-soft text-teal"><Icon className="size-6" /></span>
              <h2 className="mt-4 text-lg font-bold">{title}</h2>
              <p className="mt-1 text-slate">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const courses = await getMyCourses(user);
  const centres = [...new Set(user.memberships.map((m) => m.centre_name))].join(" · ");
  const firstName = (user.profile.full_name || user.email || "").split(" ")[0];
  return (
    <div>
      <p className="eyebrow text-teal">{t("hello", { name: firstName })}</p>
      <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{t("myCourses")}</h1>
      {centres && <p className="mt-2 flex items-center gap-1.5 text-slate"><PinIcon />{centres}</p>}
      {courses.length === 0 ? (
        <div className="mt-8"><EmptyState title={t("noCourses")} body={t("noCoursesBody")} /></div>
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <li key={c.id}>
              <Link href={`/courses/${c.id}`} className="card card-link flex h-full flex-col overflow-hidden">
                <span className="banner flex h-28 items-end justify-between p-4">
                  <span className="relative z-10 grid size-12 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur">
                    <BookIcon className="size-6" />
                  </span>
                  <span className="pill relative z-10 bg-white text-teal-deep">{t(`role.${c.my_role}`)}</span>
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <h2 className="text-xl font-bold">{c.title}</h2>
                  <p className="mt-1 flex-1 text-slate" dir="auto">{c.description}</p>
                  <span className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-4 text-sm text-slate">
                    <span className="flex items-center gap-1.5"><UserIcon />{c.teacher_name}</span>
                    <span className="flex items-center gap-1.5"><BookIcon className="size-4" />{c.lesson_count}</span>
                    <span className="flex items-center gap-1.5"><PinIcon />{c.centre_name}</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
