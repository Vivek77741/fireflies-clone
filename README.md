# Fireflies.ai Clone — Meeting Notes & Transcription Platform

**Live Demo:** https://frontend-one-umber-22.vercel.app

A full-stack clone of **Fireflies.ai** built with **Next.js (TypeScript)**, **FastAPI (Python)**, **SQLite**, and **Google Gemini AI**. Browse a searchable library of meetings, inspect interactive speaker-labeled transcripts with bi-directional media player & multi-speaker voice sync, read AI Super Summaries and extracted action items, ask **AskFred** grounded questions with clickable timestamp citations, clip Soundbites, and export notes to Markdown, TXT, or PDF.

---

## Table of Contents
1. [Screenshots & UI Walkthrough](#screenshots--ui-walkthrough)
2. [Tech Stack](#tech-stack)
3. [Features Implemented](#features-implemented)
4. [Project Structure](#project-structure)
5. [Architecture Overview](#architecture-overview)
6. [Database Schema & Design Decisions](#database-schema--design-decisions)
7. [API Overview & Examples](#api-overview--examples)
8. [Supported Transcript Formats](#supported-transcript-formats)
9. [Local Setup Instructions](#local-setup-instructions)
10. [Environment Variables](#environment-variables)
11. [Assumptions & Trade-offs](#assumptions--trade-offs)

---

## Screenshots & UI Walkthrough

### 1. 3-Pane Meeting Detail Workspace & Synced Media Player
![3-Pane Meeting Detail Workspace](docs/screenshots/meeting-detail-3pane.jpg)

- **Left Navigation & Top Bar:** Fireflies workspace shell with quick **Add to Live Meeting** button, navigation links (`Meetings`, `Uploads`, `Soundbites`, `Integrations`, `Team`, `Settings`), **`Ctrl+K` Global Search**, Dark/Light mode toggle, notifications, and profile (**Vivek**).
- **Left Pane (AI Smart Filters & Analytics):** Filter the transcript by **All Transcript**, **Questions**, or **Highlights & Notes**; view the **Sentiment breakdown** (`Positive / Neutral / Negative %`); inspect **Speaker Talk-Time & Word Count** bars (click any speaker to filter their lines); and jump directly to **Chapters**.
- **Center Pane (AI Super Summary & Action Items):** Displays the **Meeting Overview**, **Shorthand Bullet Notes**, one-click **"Regenerate with Gemini"** button, and an interactive **Action Items** checklist with assignees, due dates, priorities, and clickable source timestamps (`01:16`).
- **Right Pane (Interactive Transcript):** Color-coded speaker avatars, timestamps, question badges (`Q`), live **search-within-transcript** with match highlighting, and **Auto-scroll** toggle. Clicking any line seeks the media player immediately.
- **Bottom Sticky Media Player:** Play/Pause with multi-speaker browser voice playback, `-10s`/`+10s` skip, `0.75x`–`2x` speed control, active speaker indicator, seek bar with chapter markers, and mute toggle.

### 2. AskFred AI — Gemini-Powered Meeting Chat
![AskFred AI Meeting Chat](docs/screenshots/askfred-ai-chat.png)

- **One-Click Quick Prompts:** Instant starter chips (*"Summarize the key decisions"*, *"List all action items and owners"*, *"What blockers or risks were mentioned?"*) plus a free-form chat input.
- **Transcript-Grounded Answers:** Powered by **Google Gemini (`gemini-2.5-flash`)** using the full meeting transcript, overview, and action items to return accurate, clean prose answers along with clickable timestamp citations that jump straight to the referenced moment in the transcript.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS v4, Lucide Icons, Web Speech API (`speechSynthesis`) |
| **Backend** | Python 3.13, FastAPI, SQLAlchemy 2.0 ORM, Pydantic v2, Uvicorn, `httpx`, `python-dotenv`, `python-multipart` |
| **Database** | SQLite with `PRAGMA foreign_keys=ON`, cascade deletes, and composite indexing |
| **AI / LLM** | Google Gemini (`gemini-2.5-flash` with `gemini-2.0-flash` & deterministic local NLP fallback) |

---

## Features Implemented

### Core Features (Must Have)
1. **Meetings Library / Dashboard (`/`)**
   - Fireflies workspace shell with collapsible left navigation rail, top navbar, workspace KPIs (Total Meetings, Recorded Audio, Open Action Items, Saved Soundbites), notifications popover, and profile/settings.
   - Search & filter meetings by title, transcript content, participant, topic tag, date (`date_from`), and starred status.
   - Sort by recency (`Newest first`, `Oldest first`) or duration (`Longest duration`).
2. **3-Pane Meeting & Transcript Detail View (`/meetings/[id]`)**
   - **Left Panel (AI Analytics & Outline):** AI Smart Filters (`All`, `Questions`, `Highlights & Notes`), Sentiment breakdown bar (`Positive / Neutral / Negative %`), clickable Speaker Talk-Time analytics bars (click any speaker to filter transcript), and clickable Chapters/Outline jump links.
   - **Center Panel (AI Super Summary, AskFred & Clips):**
     - **AI Super Summary:** Executive overview, shorthand bullet notes, extracted keywords, **"Regenerate with Gemini"** one-click refresh, and interactive **Action Items CRUD** (check/uncheck, inline edit text/assignee/due date, add new task with priority, delete, click source timestamp to jump).
     - **AskFred AI:** Grounded Q&A chat with quick-prompt chips, clean bold/bullet formatting, and clickable transcript citations.
     - **Notes & Clips:** Consolidated view of all comments, highlights, and soundbites anchored to the meeting.
   - **Right Panel (Interactive Transcript):** Color-coded speaker avatars, timestamps, question badges, live **search-within-transcript** with `<mark>` yellow highlighting and prev/next match navigation (`2/5`), auto-scroll toggle, and hover toolbar (**Highlight**, **Soundbite**, **Comment**, **Copy**).
   - **Sticky Media Player:** Play/Pause with **live browser-native multi-speaker voice playback** (Web Speech API assigning distinct voice/pitch per speaker), `-10s`/`+10s`, playback speed (`0.75x`–`2x`), mute toggle, chapter markers on seek bar, active speaker badge, and **bi-directional sync** (clicking any transcript line seeks the player; playback/scrubbing highlights and auto-scrolls the active transcript line).
3. **Full CRUD & Persistence**
   - Create meetings via **Pasted Transcript**, **File Upload (`.vtt`, `.txt`, `.json`)**, or **Metadata Form**.
   - Edit meeting metadata (title, description, platform, participants, tags, star status).
   - Delete meetings with full SQLite cascade cleanup.
   - Add, edit, toggle completion, and delete action items.
4. **Placeholder ("Coming Soon") Sections**
   - Live Bot modal (*"Add Fred to Live Meeting"*), direct audio/video speech-to-text banner (`/uploads`), Integrations gallery (`/integrations`: Zoom, Google Meet, Teams, Google Calendar, Slack, Salesforce, HubSpot, Notion), Team & Sharing (`/team`), and Workspace Settings (`/settings`) assuming default logged-in user **Vivek**.

### Bonus Features Implemented
- **Comments, Highlights & Soundbites** on transcript segments + dedicated `/soundbites` library with jump-to-timestamp deep links.
- **Export** meeting summary & full transcript as **Markdown (`.md`)**, **Plain Text (`.txt`)**, or **Print / Save PDF**.
- **Global Search (`Ctrl+K`)** across meeting titles, summaries, speakers, and transcript lines with `?t=seconds` deep-linking.
- **Tags / Topics** with workspace-wide filtering.
- **AskFred AI** Gemini-powered meeting Q&A chat with clickable timestamp citations.
- **Dark Mode** persisted in `localStorage`.

---

## Project Structure

```text
fireflies-clone/
├── backend/
│   ├── app/
│   │   ├── main.py                      # FastAPI app, CORS middleware, lifespan (init + auto-seed)
│   │   ├── config.py                    # Environment config (.env loader, DB URL, GEMINI_API_KEY)
│   │   ├── database.py                  # SQLAlchemy engine, SessionLocal, SQLite FK pragma hook
│   │   ├── models.py                    # 7 normalized SQLAlchemy ORM models + indexes
│   │   ├── schemas.py                   # Pydantic v2 request/response schemas
│   │   ├── seed.py                      # Idempotent seeder (10 realistic meetings + transcripts)
│   │   ├── routers/
│   │   │   ├── meetings.py              # Meetings CRUD, file upload, export, regenerate, AskFred
│   │   │   ├── action_items.py          # Action items CRUD & completion toggle
│   │   │   ├── annotations.py           # Comments, highlights, and soundbites CRUD
│   │   │   ├── search.py                # Global cross-meeting search
│   │   │   └── tags.py                  # Workspace tags with meeting counts
│   │   └── services/
│   │       ├── transcript_parser.py     # Parsers for .vtt, .txt, .json & pasted transcripts
│   │       ├── summarizer.py            # Gemini AI analyzer + AskFred Q&A + local NLP fallback
│   │       └── exporter.py              # Markdown (.md) and Plain Text (.txt) formatters
│   ├── requirements.txt
│   └── Procfile                         # Process entrypoint for Render / Railway
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx               # Root layout (ThemeProvider, ToastProvider, AppShell)
│   │   │   ├── page.tsx                 # Meetings Library / Dashboard
│   │   │   ├── meetings/[id]/page.tsx   # 3-Pane Meeting Detail + Web Speech API Media Player
│   │   │   ├── soundbites/page.tsx      # Soundbites, Highlights & Comments library
│   │   │   ├── uploads/page.tsx         # Upload / Paste transcript center
│   │   │   ├── integrations/page.tsx    # Integrations hub (Coming Soon)
│   │   │   ├── team/page.tsx            # Team & Collaboration (Coming Soon)
│   │   │   └── settings/page.tsx        # Profile, Dark Mode & Workspace Settings
│   │   ├── components/
│   │   │   ├── layout/AppShell.tsx      # Sidebar, TopNavbar, Ctrl+K Global Search, Live Bot Modal
│   │   │   ├── meetings/                # CreateMeetingModal, EditMeetingModal
│   │   │   └── detail/                  # LeftAnalyticsPanel, SummaryNotesPanel, TranscriptPanel, MediaPlayerBar
│   │   ├── contexts/                    # ThemeContext (Dark/Light), ToastContext
│   │   └── lib/                         # Typed API client (api.ts), types.ts, format.ts
│   ├── package.json
│   └── next.config.ts
├── render.yaml                          # Render Blueprint config for 1-click backend deploy
└── README.md
```

---

## Architecture Overview

### High-Level Component Diagram

```text
┌─────────────────────────────────────────┐       REST / JSON       ┌─────────────────────────────────────────┐
│         Next.js Frontend (TS)           │ ◄─────────────────────► │        FastAPI Backend (Python)         │
│  - AppShell (Sidebar, Ctrl+K, Theme)    │                         │  - Routers: meetings, action_items,     │
│  - Meetings Dashboard & Filter Engine   │                         │    annotations, search, tags            │
│  - 3-Pane Detail View                   │                         │  - Services: transcript_parser,         │
│  - Bi-Directional Player + Web Speech   │                         │    summarizer, exporter                 │
└─────────────────────────────────────────┘                         └───────────┬──────────────────┬──────────┘
                                                                                │                  │
                                                                 SQLAlchemy ORM │                  │ HTTPS (httpx)
                                                                                ▼                  ▼
                                                                    ┌───────────────────┐  ┌───────────────────┐
                                                                    │ SQLite Database   │  │ Google Gemini API │
                                                                    │ (fireflies.db)    │  │ gemini-2.5-flash  │
                                                                    │ 7 tables + FK     │  │ (optional w/      │
                                                                    │ cascade deletes   │  │  local fallback)  │
                                                                    └───────────────────┘  └───────────────────┘
```

### Transcript Ingestion & AI Analysis Flow

```mermaid
sequenceDiagram
    participant U as User (Next.js)
    participant API as FastAPI Router
    participant P as Transcript Parser
    participant AI as Gemini / Fallback Analyzer
    participant DB as SQLite (SQLAlchemy)

    U->>API: POST /api/meetings or /upload (.vtt/.txt/.json)
    API->>P: parse_transcript_content()
    P-->>API: Normalized timestamped segments
    API->>AI: analyze_meeting_transcript()
    AI-->>API: Overview, bullets, keywords, chapters, action items, sentiment
    API->>DB: Insert Meeting + Participants + Segments + Chapters + Tasks + Tags
    DB-->>API: Persisted MeetingDetail
    API-->>U: 201 Created (redirect to 3-Pane Detail View)
```

---

## Database Schema & Design Decisions

Foreign key enforcement (`PRAGMA foreign_keys=ON`) is attached to every SQLite connection via a SQLAlchemy `connect` event listener, guaranteeing referential integrity and automatic cascade deletes.

```mermaid
erDiagram
    MEETINGS ||--o{ PARTICIPANTS : has
    MEETINGS ||--o{ TRANSCRIPT_SEGMENTS : contains
    MEETINGS ||--o{ CHAPTERS : outlines
    MEETINGS ||--o{ ACTION_ITEMS : extracts
    MEETINGS ||--o{ ANNOTATIONS : includes
    MEETINGS }o--o{ TAGS : tagged_with
    PARTICIPANTS ||--o{ TRANSCRIPT_SEGMENTS : speaks
    TRANSCRIPT_SEGMENTS ||--o{ ANNOTATIONS : anchored_to

    MEETINGS {
        string id PK
        string title
        text description
        datetime meeting_date
        int duration_seconds
        string platform
        string host_name
        boolean is_starred
        text summary_overview
        json summary_bullets
        json keywords
        float sentiment_positive
        float sentiment_neutral
        float sentiment_negative
        datetime created_at
        datetime updated_at
    }
    PARTICIPANTS {
        string id PK
        string meeting_id FK
        string name
        string email
        string avatar_color
        float talk_time_seconds
        int word_count
    }
    TRANSCRIPT_SEGMENTS {
        string id PK
        string meeting_id FK
        string participant_id FK
        string speaker_name
        float start_time
        float end_time
        text text
        string sentiment
        boolean is_question
        int order_index
    }
    CHAPTERS {
        string id PK
        string meeting_id FK
        string title
        text summary
        float start_time
        float end_time
        int order_index
    }
    ACTION_ITEMS {
        string id PK
        string meeting_id FK
        text text
        string assignee
        string due_date
        boolean is_completed
        string priority
        float source_timestamp
        datetime created_at
    }
    TAGS {
        string id PK
        string name UK
        string color
    }
    ANNOTATIONS {
        string id PK
        string meeting_id FK
        string segment_id FK
        string kind
        string author_name
        string title
        text content
        datetime created_at
    }
```

### Schema Highlights
- **Composite Index (`ix_segments_meeting_order`)** on `transcript_segments(meeting_id, order_index)` keeps chronological transcript retrieval fast even on long multi-hour meetings.
- **Normalized Entities vs. JSON Columns:** Core interactive entities that require independent querying, filtering, or CRUD (`participants`, `transcript_segments`, `chapters`, `action_items`, `tags`, `annotations`) are first-class relational tables; read-together summary metadata (`summary_bullets`, `keywords`) uses JSON columns on `meetings` to avoid unnecessary joins.
- **UUID Primary Keys** prevent enumeration and make client-side routing (`/meetings/{id}`) clean and collision-free.
- **Idempotent Startup Seeding:** On startup, `seed_database()` checks existing meeting titles and inserts only missing seed meetings, preserving any user-created meetings across restarts.

---

## API Overview & Examples

Interactive OpenAPI / Swagger docs are automatically served at `http://localhost:8000/docs`.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/meetings/stats` | Workspace KPIs (total meetings, duration, open tasks, soundbites) |
| `GET` | `/api/meetings` | List meetings (`search`, `participant`, `tag`, `platform`, `date_from`, `date_to`, `starred`, `sort`) |
| `GET` | `/api/meetings/{id}` | Full meeting detail (participants, segments, chapters, action items, tags, annotations) |
| `POST` | `/api/meetings` | Create meeting (form, structured segments, or pasted transcript) with AI analysis |
| `POST` | `/api/meetings/upload` | Multipart upload of `.vtt`, `.txt`, or `.json` transcript file |
| `PATCH` | `/api/meetings/{id}` | Update title, description, platform, participants, tags, summary, or star status |
| `DELETE` | `/api/meetings/{id}` | Delete meeting and cascade all child records |
| `GET` | `/api/meetings/{id}/export?format=md\|txt` | Download formatted Markdown or Plain Text export |
| `POST` | `/api/meetings/{id}/regenerate` | Re-run Gemini AI analysis to refresh summary, chapters, keywords, sentiment & tasks |
| `POST` | `/api/meetings/{id}/ask` | AskFred grounded Q&A returning an answer + clickable transcript citations |
| `POST` | `/api/meetings/{id}/action-items` | Create an action item |
| `PATCH` | `/api/action-items/{item_id}` | Edit text, assignee, due date, priority, or toggle `is_completed` |
| `DELETE` | `/api/action-items/{item_id}` | Delete an action item |
| `GET` | `/api/annotations?kind=soundbite\|highlight\|comment` | List workspace clips/notes (optionally filtered by kind) |
| `POST` | `/api/meetings/{id}/annotations` | Create a comment, highlight, or soundbite anchored to a transcript segment |
| `DELETE` | `/api/annotations/{id}` | Delete an annotation |
| `GET` | `/api/search?q=...` | Global search across titles, summaries, speakers, and transcript segments |
| `GET` | `/api/tags` | List all workspace tags with meeting counts |

### Sample API Calls

**Create a meeting from pasted transcript:**
```bash
curl -X POST http://localhost:8000/api/meetings \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Q1 Launch Readiness",
    "platform": "zoom",
    "participants": ["Vivek", "Priya Nair"],
    "tags": ["Product", "Launch"],
    "raw_transcript": "[00:00] Vivek: Let us review the launch checklist.\n[00:14] Priya Nair: I will finish QA testing by Friday."
  }'
```

**AskFred Q&A:**
```bash
curl -X POST http://localhost:8000/api/meetings/<MEETING_ID>/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "Who owns QA testing and when is it due?"}'
```
Example response:
```json
{
  "answer": "Priya Nair is responsible for finishing QA testing by Friday.",
  "citations": [
    {
      "segment_id": "a1b2c3d4-...",
      "speaker_name": "Priya Nair",
      "start_time": 14.0,
      "text": "I will finish QA testing by Friday."
    }
  ]
}
```

---

## Supported Transcript Formats

The parser (`backend/app/services/transcript_parser.py`) automatically detects and normalizes:

- **Plain Text (`.txt` or pasted):**
  ```text
  [00:00] Vivek: Welcome everyone to the roadmap sync.
  [00:15] Priya Nair: Thanks! Let's review customer feedback first.
  ```
  *(Also supports `Speaker (00:15): text` and un-timestamped lines with automatic speaking-rate timestamp estimation.)*

- **WebVTT (`.vtt`):**
  ```vtt
  WEBVTT

  00:00:00.000 --> 00:00:08.000
  <v Vivek>Welcome everyone to the roadmap sync.</v>
  ```

- **JSON (`.json`):**
  ```json
  [
    { "speaker": "Vivek", "start_time": 0, "end_time": 8, "text": "Welcome everyone." },
    { "speaker": "Priya Nair", "start_time": 8, "end_time": 16, "text": "Happy to be here." }
  ]
  ```

---

## Local Setup Instructions

### Prerequisites
- **Node.js 20+** and **npm**
- **Python 3.11+**

### 1. Clone the Repository
```bash
git clone https://github.com/Vivek77741/fireflies-clone.git
cd fireflies-clone
```

### 2. Backend Setup (FastAPI + SQLite)
```bash
cd backend
python -m venv .venv

# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
On first startup, the backend automatically creates `backend/fireflies.db` and seeds **10 realistic meetings** with full transcripts, summaries, chapters, action items, and soundbites.

*(Optional)* Create `backend/.env` to enable live **Google Gemini AI** summaries & AskFred chat:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Frontend Setup (Next.js)
Open a second terminal:
```bash
cd frontend
npm install
```
Create `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```
Start the dev server:
```bash
npm run dev
```
Open **http://localhost:3000** in your browser.

---

## Environment Variables

| Variable | Location | Required | Default | Description |
|---|---|---|---|---|
| `GEMINI_API_KEY` | `backend/.env` | Optional | `""` | Enables Gemini (`gemini-2.5-flash`) for AI summaries, chapters, action items, regeneration, and AskFred Q&A. Falls back to local NLP if omitted. |
| `DATABASE_URL` | `backend/.env` | Optional | `sqlite:///.../fireflies.db` | SQLAlchemy database connection URL |
| `CORS_ORIGINS` | `backend/.env` | Optional | `*` | Allowed frontend origins |
| `NEXT_PUBLIC_API_URL` | `frontend/.env.local` | Yes | `http://localhost:8000` | Base URL of the FastAPI backend |

---

## Assumptions & Trade-offs

- **Gemini AI + Local Fallback:** Using Gemini when `GEMINI_API_KEY` is configured delivers genuinely accurate summaries, action items, and AskFred Q&A, while the deterministic NLP fallback ensures the app remains 100% functional offline or without API quota.
- **Browser-Native Multi-Speaker Voice Playback:** Because real speech-to-text and audio file hosting are out of scope, the sticky media player combines a synchronized playback clock (`0.75x`–`2x` speed, `-10s`/`+10s`, chapter ticks) with the browser's **Web Speech API** (`window.speechSynthesis`), giving each speaker a distinct voice and pitch while staying bi-directionally synced with the transcript.
- **Default Logged-in User:** Assumes a default workspace user (**Vivek**, `vivek@company.com`) per the assignment specification; real OAuth/RBAC and live call bots are presented as "Coming Soon" placeholders.
