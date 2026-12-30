# ClassHub architecture

```mermaid
flowchart LR
  subgraph People
    S[Students]:::p
    T[Teachers]:::p
    A[Centre admins]:::p
    PA[Parents]:::p
  end
  subgraph Vercel["Vercel: Next.js 16 (App Router)"]
    UI[Pages and server actions<br/>English and Arabic]
    API["/api/courses, /api/tutor<br/>/api/automation/*, /api/health"]
  end
  subgraph Supabase["Supabase (one project per environment)"]
    AUTH[Auth]
    DB[(Postgres<br/>RLS on every table<br/>pgvector)]
  end
  GEM[Gemini API<br/>embeddings and answers]
  N8N[n8n<br/>reports, reminders, uptime]
  RES[Resend<br/>email]
  MCP[ClassHub MCP server<br/>on a student's machine]
  CC[MCP client]

  S & T & A --> UI
  UI --> AUTH
  UI --> DB
  API --> DB
  API -->|server only| GEM
  N8N -->|x-automation-key| API
  N8N --> RES --> PA
  RES --> S
  CC --> MCP -->|anon key, one person| DB
  classDef p fill:#e6f4f1,stroke:#0f766e
```

## The main ideas
| Idea | Where |
|---|---|
| Many centres share one database; Row Level Security keeps each centre's data inside it | `supabase/migrations/0002_access.sql`, `docs/permission-matrix.md` |
| Pages run as the signed-in person; only checked server code uses the service role | `lib/supabase/`, `lib/api.ts` |
| The AI tutor answers from the course's lessons only (RAG), with a daily limit counted in one statement | `lib/tutor/`, migration 0003 |
| Automations: n8n keeps the steps, ClassHub keeps the rules and claims each email once | `lib/automation/`, migrations 0005, 0006, 0008 |
| An AI assistant reads ClassHub through a read-only MCP server that signs in as one person | `mcp/` |
| Every attack in the threat model is a test | `docs/security/threat-model.md` |
| Production changes only through an approved release, after the database | `.github/workflows/release.yml`, `docs/operations/` |

## Decisions
The reasons for each choice are in `docs/decisions.md`; what we owe is in `docs/tech-debt.md`.
