# Spec: the ClassHub MCP server

Branch: `feature/mcp-server`.

## Goal
A student connects an AI assistant to ClassHub and asks "Plan my study for this week". It reads
the student's own courses, due work and lessons through ClassHub's MCP server, and suggests
a plan. The assistant can read; it cannot change anything in ClassHub.

## In scope
- `mcp/classhub-server.ts`: an MCP server over stdio, started by the MCP client from `.mcp.json`.
- It signs in as ONE ClassHub person (`CLASSHUB_EMAIL`, `CLASSHUB_PASSWORD` in `.env.local`)
  with the public anon key, so Row Level Security limits it to that person's data.
  It never uses the service role key.
- Three read-only tools (annotated `readOnlyHint`):
  - `list_my_courses`: courses with centre, teacher and number of lessons.
  - `list_due_work` `{ days: 1–30, default 7 }`: assignments not handed in, due within the
    days, plus missed ones from the last 14 days, with their status.
  - `get_lesson` `{ course_id, position }`: one lesson's text, marked as teacher-written data.
- Tool logic in `mcp/tools.ts`, unit tested with a fake database.

## Out of scope
Tools that write (hand in work, ask the tutor), teacher or admin tools, hosting the server
online (remote MCP with OAuth).

## Acceptance
1. The MCP client shows `classhub` connected with three tools.
2. Signed in as Omar, "What is due this week?" lists Times table with a loop and Area
   calculator function, and not Laila's or Delta Learning's work.
3. "Plan my study for this week" gives a plan that names the lessons to read before each assignment.
4. Asking the assistant to hand in work through ClassHub: there is no tool for it.
5. Lint, type check and unit tests pass; the server prints nothing but MCP messages on stdout.
