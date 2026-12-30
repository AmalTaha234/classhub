# Decisions

| Decision | Why |
|---|---|
| One database for all centres, with `centre_id` on every row and Row Level Security | Cheaper and simpler than one database per centre; the policies and their tests keep centres apart |
| The same stack as FoodDash (Next.js, Supabase, next-intl) | The team already knows it; new work goes into the product, not the tools |
| Policies check relationships (teaches, enrolled), through security definer helpers | A role alone ("is a teacher") would let a teacher read another teacher's course |
| No public sign-up in the MVP | Centres create accounts for their people |
| Teachers' lessons are plain text with blank lines between paragraphs | Easy to write, easy to search later for the AI tutor |
| System fonts, no web fonts | Arabic and English both read well and nothing extra loads |
| The tutor searches lesson parts by meaning (embeddings, pgvector) and answers from them only (RAG) | Answers stay inside what the teacher taught, and can name their lesson |
| `gemini-embedding-2` at 768 numbers per part; `gemini-3.5-flash-lite` for answers | 768 is Google's recommended smaller size; the flash-lite model is fast and low-cost |
| A question is counted before Gemini is called, and stays counted if Gemini fails | Counting in one database statement keeps the limit exact even for two questions at once, and a student cannot "give back" questions |
| Lessons are indexed by a script a human runs (`npm run tutor:index`) | Indexing calls Gemini and writes to the database; a person decides when |
| The MCP server runs on the student's machine over stdio and signs in as one person | Row Level Security already protects every read; no new key or server to host |
| The MCP server has read-only tools only | An AI assistant can plan with the data but cannot change grades, hand in work or spend tutor questions |
| n8n runs the weekly report; ClassHub decides who gets what and keeps the log | The workflow is easy to see and change; the rules and the data stay in one place |
| Reports are claimed before they are sent (unique per kind, week, parent, child) | A retry, a second run or two runs at once cannot send the same week twice |
| A claimed report that is never finished stays claimed | Sending twice is worse than missing once; stuck claims are visible in notification_log |
| Only the server saves tutor answers (log_tutor_answer for the service role, migration 0007) | Anything a student can call directly, they can call with any arguments: the teacher's list must be trustworthy |
| Data goes into prompts through `asData`, which removes tag openings | Escaping keeps the rules in charge without hiding code like `x < 5` from the model |
| Security headers with a Content Security Policy that allows inline scripts for now | Stops clickjacking and outside scripts today; a nonce policy is debt item 10 |
| Production is a separate Supabase project with migrations only | No demo users or test data can reach real families; staging can be reset freely |
| Vercel previews are staging; production deploys only from a version tag, after approval | Every PR is testable at its own address; production changes are deliberate and recorded |
| The database is migrated before the app is deployed; migrations are expand-then-contract | A rollback of the app is always safe, because the old app works with the new schema |
| Uptime is watched by n8n calling /api/health | Reuses a tool we already run; no new service or account |
