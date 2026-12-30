// The data part of the seed: everything except creating the Auth users.
// Kept apart so it can run on any Postgres that already has the users.
import type pg from "pg";
import { centres, courses, parentLinks, submissions, users } from "./seed-data";

const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

export async function seedData(db: pg.Client, ids: Map<string, string>): Promise<void> {
  const id = (email: string) => {
    const value = ids.get(email);
    if (!value) throw new Error(`No user id for ${email}`);
    return value;
  };

  await db.query("begin");
  try {
    // Clearing the centres removes everything that belongs to them (on delete cascade).
    await db.query("delete from public.centres");

    const centreIds = new Map<string, string>();
    for (const c of centres) {
      const { rows } = await db.query("insert into public.centres (slug, name) values ($1, $2) returning id", [c.slug, c.name]);
      centreIds.set(c.slug, rows[0].id);
    }

    for (const u of users) {
      await db.query(
        `insert into public.profiles (id, full_name) values ($1, $2)
         on conflict (id) do update set full_name = excluded.full_name`, [id(u.email), u.name]);
      await db.query("insert into public.memberships (centre_id, user_id, role) values ($1, $2, $3)",
        [centreIds.get(u.centre), id(u.email), u.role]);
    }

    for (const link of parentLinks) {
      const centre = users.find((u) => u.email === link.student)!.centre;
      await db.query("insert into public.parent_links (parent_id, student_id, centre_id) values ($1, $2, $3)",
        [id(link.parent), id(link.student), centreIds.get(centre)]);
    }

    const assignmentIds = new Map<string, string>();
    for (const c of courses) {
      const centreId = centreIds.get(c.centre);
      const { rows } = await db.query(
        "insert into public.courses (centre_id, teacher_id, title, description) values ($1, $2, $3, $4) returning id",
        [centreId, id(c.teacher), c.title, c.description]);
      const courseId: string = rows[0].id;

      for (const s of c.students) {
        await db.query("insert into public.enrolments (course_id, student_id, centre_id) values ($1, $2, $3)",
          [courseId, id(s), centreId]);
      }
      for (const [i, lesson] of c.lessons.entries()) {
        await db.query(
          "insert into public.lessons (course_id, centre_id, position, title, body) values ($1, $2, $3, $4, $5)",
          [courseId, centreId, i + 1, lesson.title, lesson.body]);
      }
      for (const a of c.assignments) {
        const { rows: arows } = await db.query(
          `insert into public.assignments (course_id, centre_id, title, instructions, due_at)
           values ($1, $2, $3, $4, $5) returning id`,
          [courseId, centreId, a.title, a.instructions, daysFromNow(a.dueInDays)]);
        assignmentIds.set(`${c.key}/${a.title}`, arows[0].id);
      }
    }

    for (const s of submissions) {
      const centre = courses.find((c) => c.key === s.course)!.centre;
      await db.query(
        `insert into public.submissions (assignment_id, student_id, centre_id, body, submitted_at, grade, feedback)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [assignmentIds.get(`${s.course}/${s.assignment}`), id(s.student), centreIds.get(centre), s.body,
          daysFromNow(-4), s.grade, s.feedback]);
    }

    await db.query("commit");
  } catch (error) {
    await db.query("rollback");
    throw error;
  }
}
