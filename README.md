# Sales Command Center

**AI-powered B2B outreach platform** — generate personalized emails and LinkedIn messages, monitor intent signals, discover leads, and prep for meetings, all from one workspace.

Built with **Next.js 16** · **React 19** · **TypeScript** · **Tailwind CSS 4** · **Prisma** · **FastAPI** · **Python 3.11+**

---

## Screenshots

> **Add your own:** start the app, capture each screen, and save to `docs/screenshots/`.

| Dashboard | Email Agent |
|:-:|:-:|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Email Agent](docs/screenshots/email-agent.png) |

| LinkedIn Agent | Intent Signals |
|:-:|:-:|
| ![LinkedIn Agent](docs/screenshots/linkedin-agent.png) | ![Intent Signals](docs/screenshots/intent-signals.png) |

| Lead Discovery | Meetings Hub |
|:-:|:-:|
| ![Lead Discovery](docs/screenshots/lead-discovery.png) | ![Meetings](docs/screenshots/meetings.png) |

| Settings |
|:-:|
| ![Settings](docs/screenshots/settings.png) |

---

## Features

### AI Email Outreach
Compose multi-stage B2B emails with product-aware AI. Select a product, template, and conversation stage; the agent generates a personalized email with subject line, body, and CTA. Gmail integration lets you push drafts directly.

### LinkedIn DM Generation
Create concise, character-count-aware LinkedIn messages tailored to each prospect's profile, company, and industry. Supports connection requests, follow-ups, and pain-point hooks.

### Intent Signal Monitoring
Track keywords across social platforms and forums. The intent listener scores each signal 1–5 and extracts company names, letting you act on buying intent in near real-time.

### Lead Discovery & Enrichment
Search for target companies by industry, size, and region. Discover contacts, generate email candidates, and enrich prospect records — all backed by configurable ICP scoring.

### Meetings Intelligence
Schedule view synced from Calendly (or demo data). Live meeting panels capture notes and transcripts; completed meetings get AI-generated insights, sentiment analysis, action items, and follow-up suggestions.

### Settings & Configuration
Manage the product catalog, email/LinkedIn message templates, RAG knowledge base documents, and LLM model configuration from a single settings hub.

### Demo Mode
Run the full UI without the Python backend. Sample prospects, demo meetings, fallback product/template catalogs, and mock dashboard stats let you walk through every feature offline.

---

## Architecture

```mermaid
flowchart LR
    subgraph browser [Browser]
        NextApp["Next.js App Router<br/>(React 19 + Tailwind)"]
    end

    subgraph nextServer [Next.js Server]
        Proxy["/api/agents/* proxy"]
        WorkspaceAPI["/api/workspace/*"]
        AuthAPI["/api/auth/*"]
        PrismaClient["Prisma Client"]
    end

    subgraph agentsBackend [FastAPI Agents Service]
        AgentsRouter["Agents Router<br/>/api/v1/agents/*"]
        SettingsRouter["/api/v1/settings/*"]
        LeadGen["/api/v1/lead-gen/*"]
        IntentRouter["/api/v1/intent/*"]
        RAG["RAG Vector Store"]
        LLM["LLM Client<br/>(OpenAI / local)"]
        AgentsDB["SQLite<br/>(agents data)"]
    end

    subgraph storage [Databases]
        WorkspaceDB["PostgreSQL / SQLite<br/>(workspace via Prisma)"]
    end

    NextApp -->|"same-origin fetch"| Proxy
    NextApp --> WorkspaceAPI
    NextApp --> AuthAPI
    Proxy -->|"HTTP forward"| AgentsRouter
    Proxy --> SettingsRouter
    Proxy --> LeadGen
    Proxy --> IntentRouter
    WorkspaceAPI --> PrismaClient
    AuthAPI --> PrismaClient
    PrismaClient --> WorkspaceDB
    AgentsRouter --> RAG
    AgentsRouter --> LLM
    AgentsRouter --> AgentsDB
    SettingsRouter --> AgentsDB
    LeadGen --> LLM
    LeadGen --> AgentsDB
    IntentRouter --> LLM
```

---

## Getting Started

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18+ |
| npm | 9+ |
| Python | 3.11+ |
| pip | latest |

### 1. Clone

```bash
git clone https://github.com/Kotha-Nikhil/ai-outreach-agents.git
cd ai-outreach-agents
```

### 2. Install dependencies

```bash
# Frontend + workspace
npm install

# Python agents backend
npm run agents:install
# — or manually:
cd emagia_agents && pip install -r requirements.txt && cd ..
```

### 3. Environment

```bash
cp .env.example .env
# Edit .env — defaults work for local dev
```

Key variables (see `.env.example` for the full list):

| Variable | Default | Purpose |
|----------|---------|---------|
| `AGENTS_API_URL` | `http://127.0.0.1:8000` | Where the Next.js proxy reaches the Python API |
| `NEXT_PUBLIC_APP_DEMO` | `true` in dev | Enable demo mode (sample data without backend) |
| `DATABASE_URL` | SQLite (Prisma default) | Workspace database connection string |

### 4. Database

```bash
npx prisma migrate dev
```

### 5. Run

Open **two terminals**:

```bash
# Terminal 1 — Next.js frontend
npm run dev
# → http://localhost:3000

# Terminal 2 — Python agents API
npm run agents:dev
# → http://127.0.0.1:8000
```

### 6. Verify

```bash
npm run agents:health
# Expected: HTTP 200
```

Or open [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) for the FastAPI Swagger UI.

---

## Project Structure

```
├── app/                        # Next.js App Router
│   ├── api/
│   │   ├── agents/[[...path]]/ # Reverse proxy to Python API
│   │   ├── auth/               # Login, register, logout
│   │   └── workspace/          # Meetings enrichment, checklists, insights
│   ├── dashboard/              # Dashboard page
│   ├── email/                  # Email agent page
│   ├── linkedin/               # LinkedIn agent page
│   ├── intent/                 # Intent signals page
│   ├── leads/                  # Lead discovery page
│   ├── meetings/               # Meetings hub page
│   ├── settings/               # Settings pages (products, templates, knowledge, models)
│   └── layout.tsx              # Root layout with auth + app shell
│
├── components/
│   ├── agents/                 # Agent page components + shared (CSVUpload, ProspectList)
│   ├── dashboard/              # DashboardContent, ActivityFeed
│   ├── demo/                   # Demo mode helpers
│   ├── layout/                 # AppShell, AppShellClient, SidebarToggle
│   ├── meetings/               # MeetingsHub, ScheduleTable, Live/Completed panels
│   ├── settings/               # Products, Templates, Knowledge, ModelConfig managers
│   └── ui/                     # Primitives (Button, Card, Input, Modal, Select, Tabs, etc.)
│
├── lib/
│   ├── api/                    # Typed fetch clients (agents.ts, meetings.ts)
│   ├── auth/                   # Session helpers
│   ├── db.ts                   # Prisma singleton
│   ├── demo/                   # Demo mode: samples, banner session, catalog fallbacks
│   └── meetings/               # Meeting helpers (transcripts, insights, demo URIs)
│
├── prisma/
│   ├── schema.prisma           # Workspace data model
│   └── migrations/             # SQL migrations
│
├── emagia_agents/              # Python FastAPI backend (see emagia_agents/README.md)
│   ├── app/
│   │   ├── agents/             # Email, LinkedIn, Intent agents
│   │   ├── api/routes/         # REST endpoints
│   │   ├── lead_generation/    # Company + contact discovery
│   │   ├── llm/                # LLM client abstraction
│   │   ├── prompts/            # Product/template prompt builders
│   │   ├── rag/                # Vector store for knowledge base
│   │   └── main.py             # FastAPI app entry + seed logic
│   ├── data/                   # SQLite DB files
│   ├── docs/                   # Product PDFs for RAG ingestion
│   └── requirements.txt
│
├── docs/screenshots/           # UI screenshots (add your own)
└── public/                     # Static assets
```

---

## Demo Mode

When `NEXT_PUBLIC_APP_DEMO` is `true` (default in development), the app provides:

- **Sample prospects** seeded into the browser (persisted in-session only, not on the server)
- **Fallback product and template catalogs** so Email/LinkedIn dropdowns are never empty
- **Mock dashboard stats and activity feed** when the backend is unreachable
- **Demo meeting schedule** with sample enrichment and AI insights
- **Dismissible "backend optional" banner** instead of error toasts

Set `NEXT_PUBLIC_APP_DEMO=false` in `.env` to disable, or start the agents API to automatically switch to live data.

---

## Backend Docs

The Python agents service has its own documentation:

- **[emagia_agents/README.md](emagia_agents/README.md)** — Setup, API endpoints, agent architecture, RAG, compliance

---

## Scripts Reference

| Script | Description |
|--------|-------------|
| `npm run dev` | Start Next.js dev server on port 3000 |
| `npm run build` | Production build |
| `npm run lint` | ESLint check |
| `npm run agents:install` | Install Python dependencies |
| `npm run agents:dev` | Start FastAPI on 127.0.0.1:8000 with hot reload |
| `npm run agents:health` | Quick health check against the agents API |

---

## License

MIT
