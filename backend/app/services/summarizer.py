import json
import re
from collections import Counter
from typing import Dict, List, Optional, Tuple

import httpx

from ..config import GEMINI_API_KEY

POSITIVE_WORDS = {
    "great", "awesome", "love", "excellent", "good", "happy", "excited", "success",
    "agreed", "perfect", "ship", "launched", "improved", "faster", "clean", "win",
    "strong", "solid", "thanks", "helpful", "resolved", "ready", "approved", "works",
}

NEGATIVE_WORDS = {
    "blocked", "blocker", "issue", "bug", "delay", "delayed", "concern", "risk",
    "problem", "fail", "failed", "slow", "churn", "expensive", "missing", "broken",
    "worried", "bottleneck", "stuck", "error", "hard", "difficult", "slip",
}

ACTION_CUES = [
    r"\b(will|i'll|we'll|going to|need to|should|let's|please|action item|follow up|send|prepare|schedule|update|share|review|finalize|create|build|fix|ship|deploy|check)\b",
]

STOPWORDS = {
    "the", "and", "for", "that", "this", "with", "from", "have", "just", "about",
    "what", "when", "where", "which", "would", "could", "should", "there", "their",
    "they", "them", "been", "were", "will", "into", "more", "some", "also", "very",
    "like", "know", "think", "going", "make", "sure", "really", "yeah", "okay",
    "right", "well", "then", "than", "here", "over", "only", "much", "need", "want",
    "our", "your", "are", "was", "but", "not", "all", "can", "had", "has", "its",
    "you", "we", "i'm", "we're", "it's", "don't", "let's", "that's", "one", "two",
}

AVATAR_PALETTE = [
    "#635BFF", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899", "#8B5CF6", "#14B8A6", "#EF4444"
]


def classify_sentiment(text: str) -> str:
    tokens = set(re.findall(r"[a-z']+", text.lower()))
    pos = len(tokens & POSITIVE_WORDS)
    neg = len(tokens & NEGATIVE_WORDS)
    if pos > neg:
        return "positive"
    if neg > pos:
        return "negative"
    return "neutral"


def is_question_text(text: str) -> bool:
    stripped = text.strip()
    if "?" in stripped:
        return True
    lower = stripped.lower()
    return lower.startswith(
        ("what ", "how ", "why ", "when ", "where ", "who ", "can we ", "should we ", "do we ", "is there ")
    )


def extract_keywords(segments: List[Dict], limit: int = 8) -> List[str]:
    counter: Counter = Counter()
    for seg in segments:
        words = re.findall(r"[A-Za-z][A-Za-z0-9\-]{3,}", seg["text"])
        for w in words:
            lw = w.lower()
            if lw not in STOPWORDS:
                counter[lw] += 1
    return [word.title() for word, _ in counter.most_common(limit)]


def extract_action_items(segments: List[Dict]) -> List[Dict]:
    items: List[Dict] = []
    seen = set()
    for seg in segments:
        text = seg["text"].strip()
        lower = text.lower()
        if any(re.search(pat, lower) for pat in ACTION_CUES) and not text.endswith("?"):
            # Pick the most actionable sentence
            sentences = re.split(r"(?<=[.!?])\s+", text)
            for sent in sentences:
                sl = sent.lower()
                if len(sent) > 20 and any(re.search(pat, sl) for pat in ACTION_CUES):
                    key = sl[:45]
                    if key not in seen:
                        seen.add(key)
                        priority = "high" if any(k in sl for k in ("urgent", "asap", "blocker", "today", "tomorrow", "friday", "critical")) else "medium"
                        items.append(
                            {
                                "text": sent.strip(),
                                "assignee": seg["speaker_name"],
                                "due_date": "Next week",
                                "priority": priority,
                                "source_timestamp": seg["start_time"],
                            }
                        )
                        break
        if len(items) >= 6:
            break
    if not items and segments:
        items.append(
            {
                "text": f"Follow up on key decisions from this session and share notes with the team.",
                "assignee": segments[0]["speaker_name"],
                "due_date": "This week",
                "priority": "medium",
                "source_timestamp": segments[0]["start_time"],
            }
        )
    return items


def generate_chapters(segments: List[Dict]) -> List[Dict]:
    if not segments:
        return []
    chunk_size = max(2, len(segments) // 3)
    chapters: List[Dict] = []
    for idx in range(0, len(segments), chunk_size):
        chunk = segments[idx : idx + chunk_size]
        if not chunk:
            continue
        kws = extract_keywords(chunk, limit=2)
        title = " & ".join(kws) if kws else f"Discussion Part {len(chapters) + 1}"
        if len(chapters) == 0:
            title = f"Opening: {title}"
        summary = chunk[0]["text"][:160].rstrip(".") + "."
        chapters.append(
            {
                "title": title,
                "summary": summary,
                "start_time": chunk[0]["start_time"],
                "end_time": chunk[-1]["end_time"],
                "order_index": len(chapters),
            }
        )
        if len(chapters) >= 4:
            break
    return chapters


def _analyze_with_gemini(title: str, enriched_segments: List[Dict]) -> Optional[Dict]:
    if not GEMINI_API_KEY or not enriched_segments:
        return None

    transcript_lines = "\n".join(
        f"[{idx + 1}] ({_fmt_mmss(seg['start_time'])}) {seg['speaker_name']}: {seg['text']}"
        for idx, seg in enumerate(enriched_segments)
    )
    total_lines = len(enriched_segments)

    prompt = f"""You are Fireflies.ai's AI meeting analyst.
Analyze the meeting transcript below and produce a highly accurate, concise, structured meeting summary.
Stay strictly grounded in what was actually said. Never include line numbers or IDs in text fields.

MEETING TITLE: {title}
TOTAL LINES: {total_lines}

TRANSCRIPT:
{transcript_lines}

Respond ONLY as valid JSON matching this exact schema:
{{
  "summary_overview": "2-3 sentence executive summary of what the meeting was about, key decisions, and outcomes.",
  "summary_bullets": ["3 to 5 crisp, concrete bullet-point takeaways with speaker names and specifics"],
  "keywords": ["5 to 8 concise topic keywords or phrases (1-3 words each)"],
  "sentiment": {{
    "positive": 60,
    "neutral": 30,
    "negative": 10
  }},
  "chapters": [
    {{
      "title": "Short chapter title (3-6 words)",
      "summary": "1 sentence summary of this section",
      "start_line": 1,
      "end_line": 4
    }}
  ],
  "action_items": [
    {{
      "text": "Clear, actionable task description",
      "assignee": "Exact speaker name responsible (or Unassigned)",
      "due_date": "Mentioned deadline (e.g., Friday, Tomorrow, Next week) or empty string",
      "priority": "high | medium | low",
      "source_line": 2
    }}
  ]
}}"""

    for model_name in ("gemini-2.5-flash", "gemini-2.0-flash"):
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_name}:generateContent?key={GEMINI_API_KEY}"
        )
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.2,
                "responseMimeType": "application/json",
            },
        }
        try:
            with httpx.Client(timeout=25.0) as client:
                resp = client.post(url, json=payload)
            if resp.status_code != 200:
                continue
            data = resp.json()
            raw_text = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
                .strip()
            )
            if not raw_text:
                continue
            parsed = json.loads(raw_text)

            overview = str(parsed.get("summary_overview", "")).strip()
            bullets = [str(b).strip() for b in (parsed.get("summary_bullets") or []) if str(b).strip()]
            keywords = [str(k).strip() for k in (parsed.get("keywords") or []) if str(k).strip()][:8]
            if not overview:
                continue

            # Map chapters from 1-based line numbers to real timestamps
            chapters = []
            for idx, ch in enumerate(parsed.get("chapters") or []):
                try:
                    s_idx = max(0, min(total_lines - 1, int(ch.get("start_line", 1)) - 1))
                    e_idx = max(s_idx, min(total_lines - 1, int(ch.get("end_line", s_idx + 1)) - 1))
                except (TypeError, ValueError):
                    s_idx, e_idx = 0, total_lines - 1
                ch_title = str(ch.get("title", "")).strip()
                if ch_title:
                    chapters.append(
                        {
                            "title": ch_title,
                            "summary": str(ch.get("summary", "")).strip(),
                            "start_time": enriched_segments[s_idx]["start_time"],
                            "end_time": enriched_segments[e_idx]["end_time"],
                            "order_index": idx,
                        }
                    )

            # Map action items from 1-based source_line to real source_timestamp
            action_items = []
            for item in parsed.get("action_items") or []:
                text = str(item.get("text", "")).strip()
                if not text:
                    continue
                prio = str(item.get("priority", "medium")).lower()
                if prio not in ("low", "medium", "high"):
                    prio = "medium"
                src_ts = None
                try:
                    src_line = int(item.get("source_line", 0)) - 1
                    if 0 <= src_line < total_lines:
                        src_ts = enriched_segments[src_line]["start_time"]
                except (TypeError, ValueError):
                    src_ts = None
                action_items.append(
                    {
                        "text": text,
                        "assignee": str(item.get("assignee", "Unassigned")).strip() or "Unassigned",
                        "due_date": str(item.get("due_date", "")).strip(),
                        "priority": prio,
                        "source_timestamp": src_ts,
                    }
                )

            sent = parsed.get("sentiment") or {}
            try:
                pos = float(sent.get("positive", 60))
                neu = float(sent.get("neutral", 30))
                neg = float(sent.get("negative", 10))
                total_s = pos + neu + neg
                if total_s > 0:
                    pos = round(pos / total_s * 100, 1)
                    neg = round(neg / total_s * 100, 1)
                    neu = round(max(0.0, 100.0 - pos - neg), 1)
                else:
                    pos, neu, neg = 60.0, 30.0, 10.0
            except (TypeError, ValueError):
                pos, neu, neg = 60.0, 30.0, 10.0

            return {
                "summary_overview": overview,
                "summary_bullets": bullets,
                "keywords": keywords,
                "chapters": chapters or generate_chapters(enriched_segments),
                "action_items": action_items,
                "sentiment_positive": pos,
                "sentiment_neutral": neu,
                "sentiment_negative": neg,
                "enriched_segments": enriched_segments,
            }
        except Exception:
            continue

    return None


def analyze_meeting_transcript(title: str, segments: List[Dict]) -> Dict:
    """
    AI meeting analyzer: uses Gemini (gemini-2.5-flash) when GEMINI_API_KEY is configured
    for accurate summaries, bullet notes, chapters, keywords, sentiment, and action items,
    with automatic fallback to deterministic local NLP heuristics.
    """
    if not segments:
        return {
            "summary_overview": f"Notes and recording workspace for {title}.",
            "summary_bullets": ["No transcript segments were provided yet."],
            "keywords": [],
            "chapters": [],
            "action_items": [],
            "sentiment_positive": 60.0,
            "sentiment_neutral": 30.0,
            "sentiment_negative": 10.0,
            "enriched_segments": [],
        }

    enriched = []
    sent_counts = Counter()
    speakers = []
    for idx, seg in enumerate(segments):
        sentiment = classify_sentiment(seg["text"])
        sent_counts[sentiment] += 1
        if seg["speaker_name"] not in speakers:
            speakers.append(seg["speaker_name"])
        enriched.append(
            {
                **seg,
                "sentiment": sentiment,
                "is_question": is_question_text(seg["text"]),
                "order_index": idx,
            }
        )

    # Try Gemini AI first for high-accuracy structured meeting intelligence
    gemini_result = _analyze_with_gemini(title, enriched)
    if gemini_result is not None:
        return gemini_result

    total = max(1, len(enriched))
    pos_pct = round(sent_counts["positive"] / total * 100, 1)
    neg_pct = round(sent_counts["negative"] / total * 100, 1)
    neu_pct = round(max(0.0, 100.0 - pos_pct - neg_pct), 1)

    keywords = extract_keywords(enriched, limit=8)
    chapters = generate_chapters(enriched)
    action_items = extract_action_items(enriched)

    speaker_list = ", ".join(speakers[:4])
    kw_preview = ", ".join(keywords[:4]) if keywords else "project milestones"
    overview = (
        f"In \"{title}\", {speaker_list} aligned on {kw_preview}. "
        f"The discussion covered {len(chapters)} main topic areas across {len(enriched)} transcript turns, "
        f"resulting in {len(action_items)} concrete follow-up action items."
    )

    bullets: List[str] = []
    step = max(1, len(enriched) // 4)
    for seg in enriched[::step][:4]:
        snippet = seg["text"].strip()
        if len(snippet) > 150:
            snippet = snippet[:147].rsplit(" ", 1)[0] + "..."
        bullets.append(f"{seg['speaker_name']}: {snippet}")

    return {
        "summary_overview": overview,
        "summary_bullets": bullets,
        "keywords": keywords,
        "chapters": chapters,
        "action_items": action_items,
        "sentiment_positive": pos_pct,
        "sentiment_neutral": neu_pct,
        "sentiment_negative": neg_pct,
        "enriched_segments": enriched,
    }


def _fmt_mmss(seconds: float) -> str:
    total = max(0, int(seconds))
    m, s = divmod(total, 60)
    return f"{m:02d}:{s:02d}"


def _ask_gemini(
    question: str,
    title: str,
    summary_overview: str,
    action_items: List[Dict],
    segments: List[Dict],
) -> Optional[Tuple[str, List[Dict]]]:
    if not GEMINI_API_KEY:
        return None

    transcript_lines = "\n".join(
        f"[{idx + 1}] ({_fmt_mmss(seg['start_time'])}) {seg['speaker_name']}: {seg['text']}"
        for idx, seg in enumerate(segments)
    )
    tasks_lines = "\n".join(
        f"- {a['assignee']}: {a['text']} ({'Completed' if a['is_completed'] else 'Open'})"
        for a in action_items
    ) or "None"

    prompt = f"""You are AskFred, the AI meeting assistant inside Fireflies.ai.
Answer the user's question accurately, concisely, and strictly grounded in the meeting transcript and action items below.
If the meeting does not mention something, say so clearly instead of inventing facts.

CRITICAL FORMATTING RULES:
- Write clean, human-readable prose or bullet points in "answer".
- NEVER include line numbers, segment IDs, UUIDs, or bracketed numbers like [1] inside "answer".
- Put the 1-based line numbers of the supporting transcript lines ONLY in "cited_lines".

MEETING TITLE: {title}
OVERVIEW: {summary_overview}

ACTION ITEMS:
{tasks_lines}

TRANSCRIPT:
{transcript_lines}

USER QUESTION: {question}

Respond ONLY as valid JSON matching this schema:
{{
  "answer": "Clean, well-structured answer with NO IDs or citation numbers in the text.",
  "cited_lines": [1, 3]
}}"""

    models_to_try = ["gemini-2.5-flash", "gemini-2.0-flash"]

    for model_name in models_to_try:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_name}:generateContent?key={GEMINI_API_KEY}"
        )
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.2,
                "responseMimeType": "application/json",
            },
        }
        try:
            with httpx.Client(timeout=20.0) as client:
                resp = client.post(url, json=payload)
            if resp.status_code != 200:
                continue
            data = resp.json()
            raw_text = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
                .strip()
            )
            if not raw_text:
                continue
            parsed = json.loads(raw_text)
            answer = str(parsed.get("answer", "")).strip()
            # Safety net: strip any stray UUIDs if a model ever leaks them
            answer = re.sub(
                r"\s*\(?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:,\s*[0-9a-f-]{36})*\)?",
                "",
                answer,
                flags=re.IGNORECASE,
            ).strip()
            if not answer:
                continue
            cited_lines = parsed.get("cited_lines") or []
            citations = []
            seen = set()
            for line_num in cited_lines:
                try:
                    idx = int(line_num) - 1
                except (TypeError, ValueError):
                    continue
                if 0 <= idx < len(segments) and idx not in seen:
                    seen.add(idx)
                    seg = segments[idx]
                    citations.append(
                        {
                            "segment_id": seg["id"],
                            "speaker_name": seg["speaker_name"],
                            "start_time": seg["start_time"],
                            "text": seg["text"],
                        }
                    )
            return answer, citations[:3]
        except Exception:
            continue

    return None


def answer_question_from_meeting(
    question: str,
    title: str,
    summary_overview: str,
    action_items: List[Dict],
    segments: List[Dict],
) -> Tuple[str, List[Dict]]:
    """
    Transcript-grounded Q&A (AskFred). Uses Gemini API when GEMINI_API_KEY is configured,
    with automatic fallback to deterministic keyword-based retrieval.
    """
    llm_result = _ask_gemini(question, title, summary_overview, action_items, segments)
    if llm_result is not None:
        return llm_result

    q_lower = question.lower().strip()
    q_tokens = set(re.findall(r"[a-z0-9]{3,}", q_lower)) - STOPWORDS

    # Shortcut for action items / tasks queries
    if any(k in q_lower for k in ("action item", "task", "next step", "todo", "to-do", "assigned")):
        if action_items:
            lines = [f"- **{a['assignee']}**: {a['text']} ({'Completed' if a['is_completed'] else 'Open'})" for a in action_items]
            answer = f"Here are the action items extracted from **{title}**:\n\n" + "\n".join(lines)
        else:
            answer = f"No action items have been recorded for **{title}** yet."
        citations = [
            {
                "segment_id": seg["id"],
                "speaker_name": seg["speaker_name"],
                "start_time": seg["start_time"],
                "text": seg["text"],
            }
            for seg in segments[:2]
        ]
        return answer, citations

    # Shortcut for summary / overview queries
    if any(k in q_lower for k in ("summarize", "summary", "overview", "about", "tldr", "recap")):
        citations = [
            {
                "segment_id": seg["id"],
                "speaker_name": seg["speaker_name"],
                "start_time": seg["start_time"],
                "text": seg["text"],
            }
            for seg in segments[:3]
        ]
        return f"**Summary of {title}:**\n\n{summary_overview}", citations

    # Score segments by relevance
    scored = []
    for seg in segments:
        seg_tokens = set(re.findall(r"[a-z0-9]{3,}", seg["text"].lower())) - STOPWORDS
        speaker_tokens = set(re.findall(r"[a-z0-9]{3,}", seg["speaker_name"].lower()))
        overlap = len(q_tokens & (seg_tokens | speaker_tokens))
        if "question" in q_lower and seg.get("is_question"):
            overlap += 2
        if any(k in q_lower for k in ("risk", "blocker", "concern", "issue")) and seg.get("sentiment") == "negative":
            overlap += 2
        if any(k in q_lower for k in ("decision", "agreed", "plan")) and any(
            w in seg["text"].lower() for w in ("agreed", "decide", "decision", "plan", "ship", "launch", "will")
        ):
            overlap += 2
        if overlap > 0:
            scored.append((overlap, seg))

    scored.sort(key=lambda x: x[0], reverse=True)
    top_segments = [s for _, s in scored[:3]]

    if not top_segments:
        fallback = segments[:2]
        citations = [
            {
                "segment_id": seg["id"],
                "speaker_name": seg["speaker_name"],
                "start_time": seg["start_time"],
                "text": seg["text"],
            }
            for seg in fallback
        ]
        return (
            f"I didn't find an exact phrase match in **{title}**, but here's the overall context: {summary_overview}",
            citations,
        )

    highlights = "\n".join(
        [f"- **{seg['speaker_name']}**: \"{seg['text']}\"" for seg in top_segments]
    )
    answer = (
        f"Based on the transcript for **{title}**, here are the most relevant points:\n\n"
        f"{highlights}"
    )
    citations = [
        {
            "segment_id": seg["id"],
            "speaker_name": seg["speaker_name"],
            "start_time": seg["start_time"],
            "text": seg["text"],
        }
        for seg in top_segments
    ]
    return answer, citations
