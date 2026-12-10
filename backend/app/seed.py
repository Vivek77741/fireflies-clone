from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List
from sqlalchemy.orm import Session

from .models import (
    ActionItem,
    Annotation,
    Chapter,
    Meeting,
    Participant,
    Tag,
    TranscriptSegment,
)
from .services.summarizer import AVATAR_PALETTE, classify_sentiment, is_question_text


SEED_MEETINGS: List[Dict[str, Any]] = [
    {
        "title": "Q4 Product Roadmap & AI Features Sync",
        "description": "Quarterly alignment on AI Super Summary v2, AskFred rollout, and enterprise search latency targets.",
        "days_ago": 0,
        "hours_offset": 3,
        "platform": "zoom",
        "host_name": "Vivek",
        "is_starred": True,
        "tags": ["Product", "Roadmap", "AI"],
        "summary_overview": "The product and engineering leads aligned on shipping AI Super Summary v2 and AskFred inline citations by November 15. Sarah confirmed semantic search latency dropped to 140ms, while Marcus raised a blocker around enterprise RBAC permissions that must be resolved before beta rollout.",
        "summary_bullets": [
            "AI Super Summary v2 and AskFred citation jump-links are locked for the November 15 release.",
            "Semantic transcript search P95 latency improved from 620ms down to 140ms after index tuning.",
            "Enterprise RBAC scoping for shared notebooks is the primary blocker before SOC2 customer beta.",
            "Design will deliver final dark-mode contrast specs and soundbite waveform cards by Thursday.",
        ],
        "keywords": ["Roadmap", "AskFred", "Latency", "RBAC", "Super Summary", "Dark Mode", "Beta", "Soundbites"],
        "chapters": [
            ("Opening & Q4 Priorities", "Aligning on the top three Q4 customer-facing milestones and target launch dates.", 0, 52),
            ("Search Latency & Infrastructure", "Reviewing P95 search benchmarks and hybrid indexing improvements.", 52, 108),
            ("RBAC Blocker & Security Beta", "Addressing role-based access control requirements for enterprise accounts.", 108, 168),
            ("Design Polish & Next Steps", "Finalizing dark mode contrast, soundbite sharing, and weekly release cadence.", 168, 228),
        ],
        "action_items": [
            ("Finalize RBAC permission matrix for workspace channels and share with security", "Marcus Chen", "Friday", "high", 124.0, False),
            ("Run load test on 50k transcript segments to validate 150ms P95 SLA", "Sarah Jenkins", "Wednesday", "high", 68.0, True),
            ("Deliver updated dark-mode tokens and Soundbite card specs in Figma", "Priya Nair", "Thursday", "medium", 184.0, False),
            ("Draft Q4 beta announcement email for top 25 enterprise design partners", "Vivek", "Next Monday", "medium", 210.0, False),
        ],
        "segments": [
            ("Vivek", 0, 18, "Hey everyone, thanks for jumping on. Let's lock in our Q4 roadmap today so engineering and design have zero ambiguity going into next sprint."),
            ("Priya Nair", 18, 35, "Sounds great! I pulled the latest feedback from 14 customer interviews — almost everyone asked for faster transcript search and clickable citations in AskFred."),
            ("Vivek", 35, 52, "That matches what I'm hearing from sales too. If we ship AI Super Summary v2 alongside AskFred citations by November 15, we hit our biggest retention lever."),
            ("Sarah Jenkins", 52, 74, "Good news on the search side. After restructuring our segment indexes and caching top queries, P95 latency dropped from 620ms down to 140ms."),
            ("Marcus Chen", 74, 92, "Whoa, 140ms is awesome. Does that hold up when someone searches across a workspace with ten thousand meetings?"),
            ("Sarah Jenkins", 92, 108, "I'll run a 50,000-segment stress test by Wednesday to be 100% sure, but early staging numbers look super solid."),
            ("Marcus Chen", 108, 134, "One risk I need to flag early: enterprise RBAC for shared team notebooks is still a blocker. Right now any workspace member can see private sales calls unless we add channel-level scoping."),
            ("Vivek", 134, 150, "Great catch, Marcus. We definitely cannot open the enterprise beta without channel permissions. How many days do you need to scope and implement it?"),
            ("Marcus Chen", 150, 168, "Give me until Friday to finalize the permission matrix with security, and then one sprint for backend enforcement."),
            ("Priya Nair", 168, 192, "On the UX side, I'll deliver the final dark-mode palette and interactive Soundbite cards in Figma by Thursday so frontend isn't blocked."),
            ("Sarah Jenkins", 192, 208, "Perfect. Once those tokens land, wiring up the theme switcher and soundbite drawer will be clean and fast."),
            ("Vivek", 208, 228, "Love this momentum. I'll draft the Q4 beta invite for our 25 design partners by Monday. Let's reconvene Thursday for a quick checkpoint!"),
        ],
        "annotations": [
            (3, "soundbite", "Vivek", "Search Latency 4x Improvement", "Great metric to share in our investor update and Q4 release blog."),
            (6, "comment", "Priya Nair", "", "Let's make sure the lock icon is super clear in the sidebar once RBAC ships."),
            (1, "highlight", "Vivek", "Customer Interview Insight", "Top customer request: clickable citations in AskFred."),
        ],
    },
    {
        "title": "Enterprise Customer Discovery — Acme Corp",
        "description": "Discovery call with Acme Corp's VP of Sales Operations evaluating Fireflies for 180 account executives.",
        "days_ago": 1,
        "hours_offset": 5,
        "platform": "google_meet",
        "host_name": "Vivek",
        "is_starred": True,
        "tags": ["Sales", "Enterprise", "Customer"],
        "summary_overview": "Acme Corp is looking to replace manual CRM call logging for 180 sales reps. Elena emphasized Salesforce auto-sync, custom topic trackers for competitor mentions, and SOC2 Type II compliance as non-negotiable buying criteria. A 30-day pilot for 25 reps was agreed upon pending security review.",
        "summary_bullets": [
            "Acme Corp has 180 AEs spending ~4 hours/week manually logging discovery call notes into Salesforce.",
            "Key decision criteria: automated Salesforce field sync, competitor topic tracking, and SOC2 Type II.",
            "Agreed to launch a 30-day pilot with 25 North America enterprise reps starting next month.",
            "Security questionnaire and DPA need to be returned to Acme's InfoSec team by Tuesday.",
        ],
        "keywords": ["Acme Corp", "Salesforce", "SOC2", "Pilot", "Topic Trackers", "Pricing", "CRM", "Security"],
        "chapters": [
            ("Current Workflow & Pain Points", "Understanding Acme's sales call volume and CRM hygiene bottlenecks.", 0, 56),
            ("Must-Have Features & Trackers", "Discussing competitor trackers, AI action items, and Salesforce sync.", 56, 122),
            ("Security & Pilot Scope", "Agreeing on SOC2 documentation and a 25-seat pilot timeline.", 122, 186),
        ],
        "action_items": [
            ("Send SOC2 Type II report and standard DPA to Elena's InfoSec team", "Vivek", "Tuesday", "high", 136.0, False),
            ("Configure custom competitor topic trackers for Acme pilot workspace", "David Park", "Next Wednesday", "medium", 92.0, False),
            ("Prepare 180-seat annual enterprise pricing proposal with volume tier", "Vivek", "Thursday", "high", 168.0, False),
        ],
        "segments": [
            ("Vivek", 0, 16, "Thanks for making time today, Elena. Excited to learn more about how your sales org at Acme handles call notes and coaching."),
            ("Elena Rostova", 16, 38, "Happy to be here. We have 180 account executives running about twelve discovery calls a week, and honestly CRM hygiene is our biggest headache right now."),
            ("David Park", 38, 56, "How much time are your reps currently spending writing up call summaries and updating Salesforce opportunities?"),
            ("Elena Rostova", 56, 76, "Easily four hours a week per rep. Worse, managers have no visibility into why deals stall or when competitors like Gong or Chorus come up."),
            ("Vivek", 76, 98, "That's where our Topic Trackers and AI Super Summary really shine. We can automatically flag every pricing objection or competitor mention and push structured notes right to Salesforce."),
            ("David Park", 98, 122, "I can even pre-configure custom competitor trackers for your pilot workspace next week so your managers see value on day one."),
            ("Elena Rostova", 122, 144, "That sounds very compelling. Before we touch production data though, our InfoSec team requires SOC2 Type II certification and a signed DPA. Can you send those over?"),
            ("Vivek", 144, 162, "Absolutely — we are SOC2 Type II certified and I'll send the full trust packet and DPA over by Tuesday morning."),
            ("Elena Rostova", 162, 186, "Perfect. If security signs off, let's kick off a 30-day pilot with 25 North America reps and review annual pricing for all 180 seats."),
        ],
        "annotations": [
            (3, "soundbite", "David Park", "4 hrs/week CRM Pain Point", "Direct ROI quote from VP of Sales Ops for the business case."),
            (6, "highlight", "Vivek", "Security Requirement", "SOC2 Type II + DPA required before pilot kickoff."),
        ],
    },
    {
        "title": "Weekly Engineering Architecture Review",
        "description": "Deep-dive on API pagination, SQLite indexing strategy, and background job queues for transcript ingestion.",
        "days_ago": 2,
        "hours_offset": 2,
        "platform": "teams",
        "host_name": "Sarah Jenkins",
        "is_starred": False,
        "tags": ["Engineering", "Architecture", "Backend"],
        "summary_overview": "The backend team reviewed ingestion throughput for large `.vtt` and `.json` transcripts, standardized FastAPI error contracts, and agreed on composite database indexes on `(meeting_id, order_index)` to keep detail views under 30ms.",
        "summary_bullets": [
            "Composite index on `transcript_segments(meeting_id, order_index)` cut detail query time by 70%.",
            "Transcript parser now supports `.vtt`, `.txt`, and `.json` formats with automatic speaker fallback.",
            "Team agreed to enforce foreign key cascades (`PRAGMA foreign_keys=ON`) at the SQLAlchemy connection level.",
        ],
        "keywords": ["FastAPI", "SQLite", "Indexes", "VTT Parser", "Cascades", "Schema", "Latency"],
        "chapters": [
            ("Database Schema & Indexing", "Reviewing foreign key cascades and composite segment indexes.", 0, 64),
            ("Transcript Ingestion Pipeline", "Handling edge cases in VTT timestamps and multi-speaker text files.", 64, 132),
            ("API Contracts & Observability", "Standardizing Pydantic v2 schemas and structured request logging.", 132, 180),
        ],
        "action_items": [
            ("Add composite index on transcript_segments(meeting_id, order_index)", "Sarah Jenkins", "Today", "high", 28.0, True),
            ("Write unit tests covering malformed VTT and multi-line speaker blocks", "Liam O'Connor", "Thursday", "medium", 94.0, False),
            ("Document REST API endpoints and ER diagram in repository README", "Marcus Chen", "Friday", "medium", 156.0, False),
        ],
        "segments": [
            ("Sarah Jenkins", 0, 22, "Let's walk through the backend architecture changes from this week. First up is the SQLite schema and query performance on large meetings."),
            ("Marcus Chen", 22, 44, "I noticed when we load a 90-minute transcript, sorting segments without a composite index scans the whole table. Adding an index on meeting_id and order_index should keep it under 20ms."),
            ("Sarah Jenkins", 44, 64, "Totally agree — and let's make sure we enable PRAGMA foreign_keys=ON on every SQLite connection so deleting a meeting cleanly cascades to segments, chapters, and action items."),
            ("Liam O'Connor", 64, 90, "On the ingestion side, our parser now handles WebVTT cue blocks, JSON segment arrays, and plain speaker-colon text. One tricky edge case was missing timestamps in pasted notes."),
            ("Marcus Chen", 90, 112, "How did you solve missing timestamps?"),
            ("Liam O'Connor", 112, 132, "We estimate speaking duration from word count at roughly 140 words per minute so the media player seek bar still syncs smoothly with every line."),
            ("Sarah Jenkins", 132, 158, "That's super clean. Let's also keep our Pydantic v2 schemas strictly typed so the Next.js frontend never hits unexpected nulls."),
            ("Marcus Chen", 158, 180, "I'll update the README with the full ER diagram and API reference by Friday so onboarding new engineers is effortless."),
        ],
        "annotations": [
            (5, "highlight", "Sarah Jenkins", "Smart Timestamp Estimation", "140 WPM fallback ensures player seek sync always works."),
        ],
    },
    {
        "title": "Design System & Fireflies UI Critique",
        "description": "Reviewing the 3-pane meeting detail layout, speaker color tokens, and dark mode accessibility.",
        "days_ago": 3,
        "hours_offset": 4,
        "platform": "zoom",
        "host_name": "Priya Nair",
        "is_starred": False,
        "tags": ["Design", "UI/UX", "Product"],
        "summary_overview": "Design and frontend reviewed the 3-pane workspace density, confirming that placing AI Analytics on the left, Super Summary in the center, and the Interactive Transcript on the right maximizes scannability. Accessibility contrast checks passed AA across both light and dark themes.",
        "summary_bullets": [
            "3-pane detail layout (Analytics | Summary & AskFred | Transcript) approved for desktop viewports.",
            "Sticky bottom audio player should display active speaker name and chapter tick marks on the seek bar.",
            "Speaker avatar palette locked to 8 high-contrast hues that work cleanly in both light and dark modes.",
        ],
        "keywords": ["3-Pane Layout", "Dark Mode", "Contrast", "Media Player", "Speaker Avatars", "Typography"],
        "chapters": [
            ("3-Pane Workspace Layout", "Balancing transcript readability with AI summary and speaker analytics.", 0, 58),
            ("Media Player & Sync Feedback", "Designing clear visual feedback when clicking transcript lines.", 58, 120),
        ],
        "action_items": [
            ("Add active-line purple left border and auto-scroll toggle to Transcript panel", "Priya Nair", "Wednesday", "medium", 74.0, True),
            ("Verify WCAG AA contrast ratios for all 8 speaker badge colors in dark mode", "Maya Lin", "Thursday", "medium", 104.0, False),
        ],
        "segments": [
            ("Priya Nair", 0, 24, "Welcome to design critique! Today we're reviewing the updated 3-pane meeting detail screen and sticky media player."),
            ("Maya Lin", 24, 46, "I really love how the left panel surfaces sentiment and speaker talk-time bars without crowding the transcript. Putting the transcript on the right feels super natural."),
            ("Vivek", 46, 68, "One thing users loved in testing was clicking a transcript timestamp and immediately seeing the seek bar jump — and vice versa while playing."),
            ("Priya Nair", 68, 94, "Yes! Let's highlight the active transcript block with a subtle royal-purple background tint and left accent bar so your eye never loses track during playback."),
            ("Maya Lin", 94, 120, "I'll run a final WCAG AA contrast pass on all eight speaker colors in dark mode by Thursday and drop the CSS tokens in Slack."),
        ],
        "annotations": [],
    },
    {
        "title": "Series A Investor Update Prep",
        "description": "Preparing Q3 metrics, ARR growth narrative, and product demo highlights for monthly board update.",
        "days_ago": 5,
        "hours_offset": 1,
        "platform": "google_meet",
        "host_name": "Vivek",
        "is_starred": True,
        "tags": ["Leadership", "Strategy", "Finance"],
        "summary_overview": "Leadership finalized the Q3 investor memo highlighting 32% QoQ ARR growth, net dollar retention of 124%, and declining CAC payback to 9 months. The team will include a 2-minute video walkthrough of AskFred and Soundbites in the board email.",
        "summary_bullets": [
            "Q3 ARR reached $2.4M (+32% QoQ) with Net Dollar Retention at 124%.",
            "Enterprise pipeline grew 2.1x driven by inbound requests from sales and product teams.",
            "Board memo will highlight hiring plan for 2 senior full-stack engineers and 1 enterprise AE.",
        ],
        "keywords": ["ARR", "NDR", "Investor Update", "Board Deck", "Hiring", "Pipeline", "Metrics"],
        "chapters": [
            ("Q3 Financial Highlights", "Reviewing ARR growth, retention, and burn multiple.", 0, 62),
            ("Hiring Plan & Product Demo", "Selecting product clips and Q4 headcount priorities.", 62, 128),
        ],
        "action_items": [
            ("Verify final Q3 net dollar retention cohort numbers in spreadsheet", "Jordan Blake", "Tomorrow", "high", 36.0, True),
            ("Record 2-minute Loom walkthrough of AskFred & Soundbites for investors", "Vivek", "Friday", "medium", 102.0, False),
        ],
        "segments": [
            ("Vivek", 0, 22, "Let's finalize the numbers for our monthly investor update so we can send it out Friday morning."),
            ("Jordan Blake", 22, 46, "Finance closed the books yesterday. We finished Q3 at $2.4M ARR, up 32% quarter-over-quarter, and net dollar retention ticked up to 124%."),
            ("Vivek", 46, 68, "Those are strong numbers. What happened to our CAC payback period after we launched the self-serve upload flow?"),
            ("Jordan Blake", 68, 92, "Self-serve signups brought CAC payback down from 13 months to 9 months. That's definitely worth spotlighting in the memo."),
            ("Priya Nair", 92, 114, "Should we include a short product clip? Investors always ask how our AI summaries differentiate from generic transcription tools."),
            ("Vivek", 114, 128, "Great idea — I'll record a crisp two-minute walkthrough of AskFred citations and Soundbites tomorrow afternoon."),
        ],
        "annotations": [
            (1, "soundbite", "Jordan Blake", "Q3 ARR & 124% NDR Milestone", "Headline metrics for the Q3 investor memo."),
        ],
    },
    {
        "title": "Sprint 24 Retrospective & Planning",
        "description": "Team retro covering release velocity, QA automation wins, and Sprint 25 commitments.",
        "days_ago": 7,
        "hours_offset": 6,
        "platform": "upload",
        "host_name": "Marcus Chen",
        "is_starred": False,
        "tags": ["Engineering", "Agile", "Sprint"],
        "summary_overview": "The team completed 44 of 48 story points in Sprint 24 with zero production regressions. Key retro takeaway was to break large frontend tickets into smaller vertical slices and automate API smoke tests in CI.",
        "summary_bullets": [
            "Sprint 24 velocity hit 44 story points (92% completion) with zero P0/P1 incidents.",
            "Team praised the new PR preview environments for speeding up design sign-off.",
            "Sprint 25 focus: Export to Markdown/TXT/PDF, global search modal, and action item filters.",
        ],
        "keywords": ["Sprint 24", "Velocity", "CI/CD", "Export", "Global Search", "Retrospective"],
        "chapters": [
            ("What Went Well", "Celebrating zero regressions and fast PR preview reviews.", 0, 52),
            ("Improvements & Sprint 25 Scope", "Slicing tickets smaller and prioritizing global search & exports.", 52, 116),
        ],
        "action_items": [
            ("Add automated FastAPI smoke test suite to GitHub Actions CI", "Liam O'Connor", "Next Tuesday", "medium", 76.0, False),
            ("Break Sprint 25 Global Search epic into 3-point vertical tickets", "Marcus Chen", "Monday", "low", 98.0, True),
        ],
        "segments": [
            ("Marcus Chen", 0, 20, "Happy Friday everyone! Quick retro on Sprint 24 — we closed 44 out of 48 story points and shipped with zero production regressions."),
            ("Priya Nair", 20, 40, "Huge shoutout for the PR preview links. Reviewing UI spacing live instead of screenshots saved us at least two days of back-and-forth."),
            ("Liam O'Connor", 40, 64, "What could we improve? A couple of frontend tickets were 8-pointers and stayed open until Thursday. Smaller slices would keep reviews flowing smoothly."),
            ("Sarah Jenkins", 64, 88, "Agreed. Also let's add a lightweight FastAPI smoke test in CI so we catch schema mismatches before merge."),
            ("Marcus Chen", 88, 116, "Awesome. For Sprint 25 we're committing to Global Search, Markdown/PDF export, and interactive action item editing. Let's have a great weekend!"),
        ],
        "annotations": [],
    },
    {
        "title": "Mobile App Performance & Offline Sync Triage",
        "description": "Investigating iOS cold-start latency, audio caching for offline playback, and push notification reliability.",
        "days_ago": 4,
        "hours_offset": 3,
        "platform": "zoom",
        "host_name": "Sarah Jenkins",
        "is_starred": False,
        "tags": ["Engineering", "Mobile", "Performance"],
        "summary_overview": "Mobile and backend engineers pinpointed iOS cold-start delays to synchronous SQLite migrations on the main thread. The team agreed to move migrations to a background queue, cap offline transcript cache at 50 meetings, and ship the fix in v2.4 on Wednesday.",
        "summary_bullets": [
            "Moving local DB migrations off the main thread cuts iOS cold-start time from 3.4s to 1.1s.",
            "Offline sync will pre-cache the 50 most recent meeting transcripts and AI summaries.",
            "Push notification delivery rate improved to 99.4% after upgrading the APNs token refresher.",
        ],
        "keywords": ["iOS", "Cold Start", "Offline Sync", "Caching", "APNs", "Mobile", "v2.4"],
        "chapters": [
            ("Cold-Start Bottleneck", "Profiling iOS startup traces and isolating main-thread DB locks.", 0, 54),
            ("Offline Cache & Release Plan", "Setting cache limits and locking the v2.4 mobile release window.", 54, 114),
        ],
        "action_items": [
            ("Move local SQLite migration to background dispatch queue in iOS app", "Liam O'Connor", "Tuesday", "high", 32.0, False),
            ("Add 50-meeting LRU eviction policy for offline transcript cache", "Sarah Jenkins", "Wednesday", "medium", 78.0, False),
        ],
        "segments": [
            ("Sarah Jenkins", 0, 20, "Let's dive into the mobile performance telemetry from last week. Our iOS cold-start time jumped to 3.4 seconds on older devices."),
            ("Liam O'Connor", 20, 42, "I profiled it in Instruments — we're running synchronous SQLite schema checks on the main thread before the home feed mounts. Moving that to a background queue drops startup to 1.1 seconds."),
            ("Priya Nair", 42, 60, "That'll feel night and day. What about commuters reading transcripts on the subway without signal?"),
            ("Sarah Jenkins", 60, 86, "We're adding an offline LRU cache for the 50 most recent meetings — summaries, action items, and full transcripts will load instantaneously offline."),
            ("Liam O'Connor", 86, 114, "Awesome, I'll have the background migration PR up by Tuesday so we can cut the v2.4 release candidate on Wednesday afternoon."),
        ],
        "annotations": [
            (1, "highlight", "Sarah Jenkins", "3x Faster iOS Startup", "Moving DB checks off the main thread reduces cold start from 3.4s to 1.1s."),
        ],
    },
    {
        "title": "Q4 Marketing Campaign & Product Hunt Launch",
        "description": "Coordinating launch assets, demo video script, and community outreach for Fireflies AI Super Summary v2.",
        "days_ago": 6,
        "hours_offset": 2,
        "platform": "google_meet",
        "host_name": "Priya Nair",
        "is_starred": True,
        "tags": ["Marketing", "Launch", "Growth"],
        "summary_overview": "Marketing and design finalized the Product Hunt launch checklist for Tuesday at 12:01 AM PT. The campaign centers on a 90-second interactive demo of AskFred citations and Soundbites, backed by an email blast to 18,000 waitlist subscribers.",
        "summary_bullets": [
            "Product Hunt launch locked for Tuesday 12:01 AM PT with Vivek as maker lead.",
            "Hero gallery will showcase 3-pane transcript sync, AskFred citations, and dark mode.",
            "Waitlist email sequence goes out to 18k subscribers at 8 AM PT on launch day.",
        ],
        "keywords": ["Product Hunt", "Launch", "Waitlist", "Demo Video", "AskFred", "Growth"],
        "chapters": [
            ("Launch Timeline & Positioning", "Locking the Product Hunt tagline and Tuesday launch schedule.", 0, 50),
            ("Demo Video & Distribution", "Reviewing the 90-second product reel and email campaign.", 50, 108),
        ],
        "action_items": [
            ("Export 4K dark-mode product gallery screenshots for Product Hunt", "Priya Nair", "Monday", "high", 42.0, False),
            ("Schedule launch-day email blast to 18k waitlist subscribers", "Maya Lin", "Monday", "medium", 82.0, True),
        ],
        "segments": [
            ("Priya Nair", 0, 22, "We're one week out from our Product Hunt launch! Let's lock the messaging and make sure every visual asset is pixel-perfect."),
            ("Maya Lin", 22, 46, "Our tagline 'Turn every meeting into searchable intelligence' tested highest in copy reviews. Do we have the dark-mode hero screenshots ready?"),
            ("Priya Nair", 46, 68, "I'll export the crisp 4K screenshots of the 3-pane workspace and Soundbites library by Monday noon."),
            ("Vivek", 68, 90, "Perfect. Maya, can we schedule the waitlist blast to all 18,000 subscribers for 8 AM Pacific on Tuesday so momentum builds early?"),
            ("Maya Lin", 90, 108, "Already drafted in Customer.io — I'll schedule it Monday right after we do a final QA pass on the demo link."),
        ],
        "annotations": [
            (1, "soundbite", "Priya Nair", "Winning Launch Tagline", "Turn every meeting into searchable intelligence."),
        ],
    },
    {
        "title": "SOC2 Compliance & Security Audit Readiness",
        "description": "Pre-audit walkthrough with security lead covering encryption at rest, audit logs, and vendor access controls.",
        "days_ago": 8,
        "hours_offset": 4,
        "platform": "teams",
        "host_name": "Marcus Chen",
        "is_starred": False,
        "tags": ["Security", "Compliance", "Enterprise"],
        "summary_overview": "The security review confirmed 94% of SOC2 Type II controls are already passing in Vanta. Two remaining items — automated quarterly access reviews and 90-day API key rotation alerts — will be completed before the external auditor kickoff next Thursday.",
        "summary_bullets": [
            "94% of SOC2 Type II controls are green in Vanta with AES-256 encryption verified.",
            "Remaining gaps: quarterly IAM access review sign-off and automated API key rotation alerts.",
            "External audit firm starts evidence sampling next Thursday.",
        ],
        "keywords": ["SOC2", "Vanta", "Encryption", "IAM", "Audit", "API Keys", "Security"],
        "chapters": [
            ("Control Status & Vanta Score", "Reviewing passing encryption and infrastructure controls.", 0, 52),
            ("Final Gaps Before Auditor Kickoff", "Assigning IAM access review and key rotation alerts.", 52, 106),
        ],
        "action_items": [
            ("Complete Q4 IAM access review and upload sign-off to Vanta", "Marcus Chen", "Wednesday", "high", 66.0, False),
            ("Enable 90-day secret rotation webhook alerts in production", "Sarah Jenkins", "Wednesday", "medium", 88.0, False),
        ],
        "segments": [
            ("Marcus Chen", 0, 24, "Thanks for joining the SOC2 readiness check. Good news — we're sitting at 94% passing controls in Vanta with encryption at rest and TLS 1.3 fully verified."),
            ("Jordan Blake", 24, 48, "That's huge for our enterprise pipeline like Acme Corp. What are the last 6% of controls we need to close before the auditor starts Thursday?"),
            ("Marcus Chen", 48, 74, "Just two items: I need to sign off on the quarterly IAM access review, and we need automated 90-day alerts for API key rotation."),
            ("Sarah Jenkins", 74, 94, "I can wire up the 90-day key rotation webhook alert by Wednesday afternoon — it's a clean Terraform change."),
            ("Jordan Blake", 94, 106, "Awesome. Once those turn green, we'll be 100% ready for evidence collection."),
        ],
        "annotations": [],
    },
    {
        "title": "Customer Success Renewal Review — Globex Industries",
        "description": "Quarterly business review with Globex Industries covering adoption metrics, expansion seats, and feature requests.",
        "days_ago": 9,
        "hours_offset": 1,
        "platform": "zoom",
        "host_name": "Vivek",
        "is_starred": False,
        "tags": ["Customer", "Sales", "Renewal"],
        "summary_overview": "Globex Industries reported 89% weekly active usage across their 60 product and customer success managers and verbally committed to renewing early while expanding by 40 additional seats. Their top feature request is bulk PDF/Markdown export for executive quarterly packets.",
        "summary_bullets": [
            "Globex achieved 89% WAU across 60 seats, saving managers an estimated 5 hours/week.",
            "Verbal commitment to renew 2 months early and expand from 60 to 100 seats.",
            "Requested bulk Markdown/PDF export for quarterly executive business reviews.",
        ],
        "keywords": ["Globex", "Renewal", "Expansion", "Adoption", "Export", "WAU"],
        "chapters": [
            ("Adoption & ROI Metrics", "Reviewing 89% weekly active usage and time saved across teams.", 0, 48),
            ("Seat Expansion & Feature Requests", "Aligning on 100-seat renewal terms and export workflows.", 48, 104),
        ],
        "action_items": [
            ("Send 100-seat early renewal order form to Globex procurement", "Vivek", "Friday", "high", 72.0, False),
            ("Walk Globex team through Markdown and Print-PDF export workflow", "David Park", "Next Tuesday", "medium", 92.0, False),
        ],
        "segments": [
            ("Vivek", 0, 20, "Great seeing you again! Let's review your Q3 adoption numbers — your team hit 89% weekly active usage across all 60 seats."),
            ("David Park", 20, 42, "Their CS managers also created over 140 soundbites last quarter to share customer feedback directly with engineering."),
            ("Elena Rostova", 42, 66, "Honestly it's become our default meeting hub. We're ready to renew early and add 40 more seats for our European account managers."),
            ("Vivek", 66, 84, "That's wonderful to hear! I'll send the 100-seat renewal order form by Friday. Any workflow gaps we can solve next?"),
            ("Elena Rostova", 84, 104, "Our execs love exporting clean Markdown and PDF summaries for board packets — a quick walkthrough for the new EU leads would be super helpful."),
        ],
        "annotations": [
            (2, "soundbite", "Vivek", "Globex 100-Seat Expansion", "Verbal commitment to renew early and expand by 40 seats."),
        ],
    },
]

TAG_COLOR_MAP = {
    "Product": "#635BFF",
    "Roadmap": "#8B5CF6",
    "AI": "#EC4899",
    "Sales": "#10B981",
    "Enterprise": "#0EA5E9",
    "Customer": "#14B8A6",
    "Engineering": "#3B82F6",
    "Architecture": "#6366F1",
    "Backend": "#0284C7",
    "Design": "#F59E0B",
    "UI/UX": "#F97316",
    "Leadership": "#7C3AED",
    "Strategy": "#06B6D4",
    "Finance": "#059669",
    "Agile": "#84CC16",
    "Sprint": "#64748B",
    "Mobile": "#0EA5E9",
    "Performance": "#F59E0B",
    "Marketing": "#EC4899",
    "Launch": "#8B5CF6",
    "Growth": "#10B981",
    "Security": "#EF4444",
    "Compliance": "#6366F1",
    "Renewal": "#14B8A6",
}


def seed_database(db: Session) -> None:
    existing_titles = {row[0] for row in db.query(Meeting.title).all()}

    now = datetime.now(timezone.utc)
    tag_cache = {t.name: t for t in db.query(Tag).all()}

    def get_tag(name: str) -> Tag:
        if name not in tag_cache:
            t = Tag(name=name, color=TAG_COLOR_MAP.get(name, "#635BFF"))
            db.add(t)
            db.flush()
            tag_cache[name] = t
        return tag_cache[name]

    for m_data in SEED_MEETINGS:
        if m_data["title"] in existing_titles:
            continue
        meeting_dt = now - timedelta(days=m_data["days_ago"], hours=m_data["hours_offset"])
        segs = m_data["segments"]
        duration = int(max(s[2] for s in segs))

        # Sentiment counts
        sent_list = [classify_sentiment(s[3]) for s in segs]
        total = max(1, len(sent_list))
        pos = round(sent_list.count("positive") / total * 100, 1)
        neg = round(sent_list.count("negative") / total * 100, 1)
        neu = round(max(0.0, 100.0 - pos - neg), 1)

        meeting = Meeting(
            title=m_data["title"],
            description=m_data["description"],
            meeting_date=meeting_dt,
            duration_seconds=duration,
            platform=m_data["platform"],
            host_name=m_data["host_name"],
            is_starred=m_data["is_starred"],
            summary_overview=m_data["summary_overview"],
            summary_bullets=m_data["summary_bullets"],
            keywords=m_data["keywords"],
            sentiment_positive=pos,
            sentiment_neutral=neu,
            sentiment_negative=neg,
        )
        meeting.tags = [get_tag(t) for t in m_data["tags"]]
        db.add(meeting)
        db.flush()

        # Participants
        speaker_stats: Dict[str, Dict[str, Any]] = {}
        for sp, start, end, text in segs:
            if sp not in speaker_stats:
                speaker_stats[sp] = {"talk": 0.0, "words": 0}
            speaker_stats[sp]["talk"] += max(1.0, end - start)
            speaker_stats[sp]["words"] += len(text.split())

        p_map: Dict[str, Participant] = {}
        for idx, (sp, st) in enumerate(speaker_stats.items()):
            slug = sp.lower().replace(" ", ".").replace("'", "")
            p = Participant(
                meeting_id=meeting.id,
                name=sp,
                email=f"{slug}@company.com",
                avatar_color=AVATAR_PALETTE[idx % len(AVATAR_PALETTE)],
                talk_time_seconds=round(st["talk"], 1),
                word_count=st["words"],
            )
            db.add(p)
            db.flush()
            p_map[sp] = p

        # Segments
        created_segments = []
        for idx, (sp, start, end, text) in enumerate(segs):
            seg_obj = TranscriptSegment(
                meeting_id=meeting.id,
                participant_id=p_map[sp].id,
                speaker_name=sp,
                start_time=float(start),
                end_time=float(end),
                text=text,
                sentiment=sent_list[idx],
                is_question=is_question_text(text),
                order_index=idx,
            )
            db.add(seg_obj)
            db.flush()
            created_segments.append(seg_obj)

        # Chapters
        for idx, (ch_title, ch_sum, ch_start, ch_end) in enumerate(m_data["chapters"]):
            db.add(
                Chapter(
                    meeting_id=meeting.id,
                    title=ch_title,
                    summary=ch_sum,
                    start_time=float(ch_start),
                    end_time=float(ch_end),
                    order_index=idx,
                )
            )

        # Action items
        for text, assignee, due, prio, ts, completed in m_data["action_items"]:
            db.add(
                ActionItem(
                    meeting_id=meeting.id,
                    text=text,
                    assignee=assignee,
                    due_date=due,
                    priority=prio,
                    source_timestamp=ts,
                    is_completed=completed,
                )
            )

        # Annotations
        for seg_idx, kind, author, ann_title, content in m_data["annotations"]:
            if 0 <= seg_idx < len(created_segments):
                db.add(
                    Annotation(
                        meeting_id=meeting.id,
                        segment_id=created_segments[seg_idx].id,
                        kind=kind,
                        author_name=author,
                        title=ann_title,
                        content=content,
                    )
                )

    db.commit()
