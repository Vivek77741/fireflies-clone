import json
import re
from typing import Dict, List, Optional


TIMESTAMP_PATTERN = re.compile(
    r"(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?"
)

SPEAKER_TS_LINE = re.compile(
    r"^\s*(?:\[(\d{1,2}:?\d{2}(?::\d{2})?)\]\s*)?([A-Za-z][A-Za-z0-9 .'\-]{1,40}?)(?:\s*\((\d{1,2}:?\d{2}(?::\d{2})?)\))?\s*:\s*(.+)$"
)


def parse_timestamp_to_seconds(ts: str) -> float:
    match = TIMESTAMP_PATTERN.search(ts.strip())
    if not match:
        return 0.0
    h, m, s, ms = match.groups()
    hours = int(h) if h else 0
    minutes = int(m)
    seconds = int(s)
    millis = int(ms.ljust(3, "0")) / 1000.0 if ms else 0.0
    return hours * 3600 + minutes * 60 + seconds + millis


def parse_vtt(content: str) -> List[Dict]:
    lines = content.replace("\r\n", "\n").split("\n")
    segments: List[Dict] = []
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if "-->" in line:
            parts = line.split("-->")
            start = parse_timestamp_to_seconds(parts[0])
            end = parse_timestamp_to_seconds(parts[1])
            i += 1
            text_lines: List[str] = []
            while i < len(lines) and lines[i].strip() != "":
                text_lines.append(lines[i].strip())
                i += 1
            raw_text = " ".join(text_lines).strip()
            speaker = "Speaker 1"
            text = raw_text
            # Handle <v Speaker Name>Text or "Speaker Name: Text"
            v_match = re.match(r"^<v\s+([^>]+)>(.+)$", raw_text)
            if v_match:
                speaker = v_match.group(1).strip()
                text = re.sub(r"</v>", "", v_match.group(2)).strip()
            elif ":" in raw_text:
                possible_speaker, rest = raw_text.split(":", 1)
                if 1 < len(possible_speaker.strip()) <= 35 and len(rest.strip()) > 0:
                    speaker = possible_speaker.strip()
                    text = rest.strip()
            if text:
                segments.append(
                    {
                        "speaker_name": speaker,
                        "start_time": round(start, 2),
                        "end_time": round(max(end, start + 3.0), 2),
                        "text": text,
                    }
                )
        else:
            i += 1
    return segments


def parse_json_transcript(content: str) -> List[Dict]:
    data = json.loads(content)
    items = data.get("segments", data) if isinstance(data, dict) else data
    if not isinstance(items, list):
        return []
    segments: List[Dict] = []
    cursor = 0.0
    for item in items:
        if not isinstance(item, dict):
            continue
        text = str(item.get("text") or item.get("content") or "").strip()
        if not text:
            continue
        speaker = str(item.get("speaker_name") or item.get("speaker") or "Speaker 1").strip()
        raw_start = item.get("start_time", item.get("start", item.get("timestamp")))
        raw_end = item.get("end_time", item.get("end"))
        if isinstance(raw_start, (int, float)):
            start = float(raw_start)
        elif isinstance(raw_start, str) and raw_start:
            start = parse_timestamp_to_seconds(raw_start)
        else:
            start = cursor
        est_duration = max(4.0, len(text.split()) * 0.42)
        if isinstance(raw_end, (int, float)):
            end = float(raw_end)
        elif isinstance(raw_end, str) and raw_end:
            end = parse_timestamp_to_seconds(raw_end)
        else:
            end = start + est_duration
        cursor = max(cursor, end + 0.5)
        segments.append(
            {
                "speaker_name": speaker,
                "start_time": round(start, 2),
                "end_time": round(max(end, start + 2.0), 2),
                "text": text,
            }
        )
    return segments


def parse_plain_text(content: str, default_speakers: Optional[List[str]] = None) -> List[Dict]:
    lines = [ln.strip() for ln in content.replace("\r\n", "\n").split("\n") if ln.strip()]
    segments: List[Dict] = []
    cursor = 0.0
    fallback_speakers = default_speakers or ["Vivek", "Priya Nair"]
    speaker_idx = 0

    for line in lines:
        match = SPEAKER_TS_LINE.match(line)
        if match:
            ts_prefix, speaker, ts_paren, text = match.groups()
            ts_str = ts_prefix or ts_paren
            start = parse_timestamp_to_seconds(ts_str) if ts_str else cursor
            est_dur = max(4.0, len(text.split()) * 0.42)
            end = start + est_dur
            cursor = max(cursor, end + 0.8)
            segments.append(
                {
                    "speaker_name": speaker.strip(),
                    "start_time": round(start, 2),
                    "end_time": round(end, 2),
                    "text": text.strip(),
                }
            )
        else:
            # Check if line starts with a timestamp only
            ts_only = re.match(r"^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s+(.+)$", line)
            if ts_only:
                start = parse_timestamp_to_seconds(ts_only.group(1))
                text = ts_only.group(2).strip()
            else:
                start = cursor
                text = line
            speaker = fallback_speakers[speaker_idx % len(fallback_speakers)]
            speaker_idx += 1
            est_dur = max(4.0, len(text.split()) * 0.42)
            end = start + est_dur
            cursor = max(cursor, end + 0.8)
            segments.append(
                {
                    "speaker_name": speaker,
                    "start_time": round(start, 2),
                    "end_time": round(end, 2),
                    "text": text,
                }
            )

    # Fix end_time overlap so timestamps are strictly sequential if timestamps were provided
    for idx in range(len(segments) - 1):
        if segments[idx + 1]["start_time"] > segments[idx]["start_time"]:
            segments[idx]["end_time"] = round(
                min(segments[idx]["end_time"], segments[idx + 1]["start_time"]), 2
            )
    return segments


def parse_transcript_content(
    content: str,
    filename: Optional[str] = None,
    default_speakers: Optional[List[str]] = None,
) -> List[Dict]:
    stripped = content.strip()
    if not stripped:
        return []
    ext = (filename or "").lower()
    if ext.endswith(".vtt") or stripped.upper().startswith("WEBVTT") or "-->" in stripped:
        parsed = parse_vtt(stripped)
        if parsed:
            return parsed
    if ext.endswith(".json") or stripped.startswith("[") or stripped.startswith("{"):
        try:
            parsed = parse_json_transcript(stripped)
            if parsed:
                return parsed
        except Exception:
            pass
    return parse_plain_text(stripped, default_speakers=default_speakers)
