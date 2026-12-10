# Fireflies.ai Clone — Meeting Notes & Transcription Platform

A full-stack clone of **Fireflies.ai** built with **Next.js (TypeScript)**, **FastAPI (Python)**, and **SQLite**. Browse a library of meetings, inspect interactive speaker-labeled transcripts with bi-directional media player sync, review AI Super Summaries & extracted Action Items, search across all meetings, ask **AskFred** grounded questions, clip Soundbites, and export notes.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router, TypeScript), Tailwind CSS v4, Lucide Icons
- **Backend:** Python 3.13, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn
- **Database:** SQLite with enforced foreign keys (`PRAGMA foreign_keys=ON`), cascade deletes, and composite indexes

---

## Key Features

### Core Must-Haves
1. **Meetings Library / Dashboard (`/`)**
   - Fireflies workspace shell with sidebar navigation, top bar, workspace stats, and profile/settings.
   - Search & filter by title, transcript content, participant, topic tag, date range, and starred status.
   - Sort by recency (`Newest`, `Oldest`) or duration (`Longest`).
2. **3-Pane Meeting & Transcript Detail View (`/meetings/[id]`)**
   - **Left Panel:** AI Smart Filters (All / Questions / Highlights), Sentiment breakdown bar, clickable Speaker Talk-Time analytics, and Chapters/Outline jump links.
   - **Center Panel:** AI Super Summary (Overview, Shorthand Bullet Notes, Keywords, **"Regenerate with Gemini"** button), interactive Action Items CRUD checklist with clickable source timestamps, **AskFred AI** chat (powered by Gemini with clean formatting & clickable citations), and Notes/Clips tab.
   - **Right Panel:** Interactive speaker-labeled transcript with live search-within-transcript, match counter + prev/next navigation, yellow `<mark>` highlights, and hover actions (Highlight, Soundbite, Comment, Copy).
   - **Sticky Media Player:** Play/Pause with **live multi-speaker voice playback** (Web Speech API), `-10s`/`+10s`, playback speed (`0.75x`–`2x`), mute toggle, chapter tick markers, active speaker indicator, and **bi-directional sync** (clicking any transcript line seeks the player; playback/scrubbing highlights and auto-scrolls the active transcript line).
3. **Full CRUD & Persistence**
   - Create meetings by **pasting a transcript**, **uploading `.vtt` / `.txt` / `.json` files**, or filling a **metadata form**. Automatic parsing & AI summary/chapter/action-item extraction.
   - Edit meeting metadata (title, description, platform, participants, tags, star status).
   - Delete meetings (cascades cleanly in SQLite).
   - Create, edit, toggle complete, and delete action items.
4. **Placeholder ("Coming Soon") Sections**
   - Live Bot ("Add to Live Meeting" modal), direct audio/video Speech-to-Text banner, Integrations gallery (Zoom, Google Meet, Teams, Calendar, Slack, Salesforce, HubSpot, Notion), Team/Sharing page, and Workspace Settings.

### Bonus Features Implemented
- **Comments, Highlights & Soundbites** on transcript segments + dedicated `/soundbites` library.
- **Export** meeting summary & transcript to **Markdown (`.md`)**, **Plain Text (`.txt`)**, or **Print/PDF**.
- **Global Search (`Ctrl+K`)** across all meetings, summaries, and spoken transcript segments with deep-link jump-to-timestamp (`?t=seconds`).
- **Tags / Topics** with filtering across the workspace.
- **AskFred AI** transcript-grounded Q&A with clickable timestamp citations.
- **Dark Mode** toggle persisted in `localStorage`.

---

## Architecture Overview

```text
┌─────────────────────────────────────┐         HTTP / JSON         ┌────────────────────────────────────┐
│        Next.js Frontend (TS)        │ ◄─────────────────────────► │       FastAPI Backend (Python)     │
│  - AppShell (Sidebar, Ctrl+K, Theme)│                             │  - Routers: meetings, action_items │
│  - Meetings Library & Filters       │                             │    annotations, search, tags       │
│  - 3-Pane Detail + Synced Player    │                             │  - Services: transcript_parser,    │
│  - Soundbites, Uploads, Placeholders│                             │    summarizer, exporter            │
└─────────────────────────────────────┘                             └─────────────────┬──────────────────┘
                                                                                      │ SQLAlchemy ORM
                                                                                      ▼
                                                                    ┌────────────────────────────────────┐
                                                                    │      SQLite (fireflies.db)         │
                                                                    │  7 normalized tables + FK cascades │
                                                                    └────────────────────────────────────┘
```

---

## Database Schema (SQLite)

Foreign key enforcement (`PRAGMA foreign_keys=ON`) is enabled on every SQLite connection, ensuring deleting a meeting cleanly cascades to all child records (`participants`, `transcript_segments`, `chapters`, `action_items`, `annotations`, and `meeting_tags`).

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
    }
```

| Table | Purpose & Key Columns |
|---|---|
| `meetings` | Core meeting record: `id (PK)`, `title`, `description`, `meeting_date`, `duration_seconds`, `platform`, `host_name`, `is_starred`, `summary_overview`, `summary_bullets (JSON)`, `keywords (JSON)`, `sentiment_positive/neutral/negative`, timestamps |
| `participants` | Speakers/attendees per meeting: `id (PK)`, `meeting_id (FK)`, `name`, `email`, `avatar_color`, `talk_time_seconds`, `word_count` |
| `transcript_segments` | Ordered dialogue lines: `id (PK)`, `meeting_id (FK)`, `participant_id (FK)`, `speaker_name`, `start_time`, `end_time`, `text`, `sentiment`, `is_question`, `order_index`. Composite index on `(meeting_id, order_index)`. |
| `chapters` | Topic outline: `id (PK)`, `meeting_id (FK)`, `title`, `summary`, `start_time`, `end_time`, `order_index` |
| `action_items` | Extracted & user-managed tasks: `id (PK)`, `meeting_id (FK)`, `text`, `assignee`, `due_date`, `is_completed`, `priority`, `source_timestamp` |
| `tags` & `meeting_tags` | Many-to-many workspace topic tags (`id`, `name`, `color`) |
| `annotations` | Segment-anchored `comment`, `highlight`, or `soundbite` records (`id`, `meeting_id`, `segment_id`, `kind`, `author_name`, `title`, `content`) |

---

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/meetings/stats` | Workspace KPIs (total meetings, duration, open tasks, soundbites) |
| `GET` | `/api/meetings` | List meetings (`search`, `participant`, `tag`, `platform`, `date_from`, `date_to`, `starred`, `sort`) |
| `GET` | `/api/meetings/{id}` | Full meeting detail with segments, chapters, action items, tags, annotations |
| `POST` | `/api/meetings` | Create meeting (form or pasted transcript) with auto-summarization |
| `POST` | `/api/meetings/upload` | Upload `.vtt`, `.txt`, or `.json` transcript file |
| `PATCH` | `/api/meetings/{id}` | Update metadata, participants, tags, or star status |
| `DELETE` | `/api/meetings/{id}` | Delete meeting and cascade child records |
| `GET` | `/api/meetings/{id}/export?format=md\|txt` | Export meeting as Markdown or Plain Text |
| `POST` | `/api/meetings/{id}/regenerate` | Regenerate AI summary, bullets, chapters, keywords, sentiment & action items with Gemini |
| `POST` | `/api/meetings/{id}/ask` | AskFred grounded Q&A with transcript citations (Gemini-powered) |
| `POST` | `/api/meetings/{id}/action-items` | Create an action item |
| `PATCH` | `/api/action-items/{item_id}` | Edit or toggle completion on an action item |
| `DELETE` | `/api/action-items/{item_id}` | Delete an action item |
| `GET` | `/api/annotations?kind=...` | List soundbites, highlights, or comments |
| `POST` | `/api/meetings/{id}/annotations` | Create a comment, highlight, or soundbite on a segment |
| `DELETE` | `/api/annotations/{id}` | Delete an annotation |
| `GET` | `/api/search?q=...` | Global search across titles, summaries, and transcript segments |
| `GET` | `/api/tags` | List all tags with meeting counts |

---

## Local Setup Instructions

### 1. Backend (FastAPI + SQLite)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
On first startup, the backend automatically creates `backend/fireflies.db` and seeds **10 realistic meetings** with full transcripts, summaries, chapters, action items, and soundbites. Interactive API docs are available at `http://localhost:8000/docs`.

*(Optional)* Create `backend/.env` with `GEMINI_API_KEY=your_key_here` to enable **Gemini (`gemini-2.5-flash`)** for AI summaries, chapters, action items, regeneration, and AskFred chat. If omitted, the backend automatically falls back to its built-in deterministic NLP analyzer.

### 2. Frontend (Next.js)
```bash
cd frontend
npm install
# Ensure NEXT_PUBLIC_API_URL=http://localhost:8000 in frontend/.env.local
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## Assumptions & Design Decisions

- **Gemini AI + Deterministic Fallback:** When `GEMINI_API_KEY` is configured in `backend/.env` (or cloud environment variables), Gemini (`gemini-2.5-flash`) powers AI Super Summaries, Bullet Notes, Chapters, Keywords, Sentiment, Action Items, and AskFred Q&A with exact timestamp citations. If no API key is set or the network is unavailable, the backend seamlessly falls back to local NLP heuristics so the app never breaks.
- **Browser-Native Voice Playback:** Since real audio hosting and speech-to-text are out of scope, the media player combines a synchronized playback clock (`0.75x`–`2x` speed, `-10s`/`+10s`, chapter markers) with the browser's **Web Speech API** (`speechSynthesis`), assigning each speaker a distinct voice and pitch while staying bi-directionally synced with transcript lines.
- **Default Authenticated User:** Assumes a default signed-in workspace user (`Vivek`) as specified in the assignment brief.

---

## Deployment Guide

- **Backend (Render / Railway):** Deploy `backend/` as a Python web service using start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, and set `GEMINI_API_KEY` in environment variables.
- **Frontend (Vercel / Netlify):** Deploy `frontend/` with environment variable `NEXT_PUBLIC_API_URL=https://<your-backend-url>`.
