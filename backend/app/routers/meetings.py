from datetime import datetime, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import PlainTextResponse
from sqlalchemy import desc, asc
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import (
    ActionItem,
    Annotation,
    Chapter,
    Meeting,
    Participant,
    Tag,
    TranscriptSegment,
)
from ..schemas import (
    AnnotationOut,
    AskQuestionRequest,
    AskQuestionResponse,
    MeetingCreate,
    MeetingDetail,
    MeetingSummaryCard,
    MeetingUpdate,
    TagOut,
    WorkspaceStats,
)
from ..services.exporter import export_meeting_markdown, export_meeting_text
from ..services.summarizer import (
    AVATAR_PALETTE,
    analyze_meeting_transcript,
    answer_question_from_meeting,
)
from ..services.transcript_parser import parse_transcript_content

router = APIRouter(prefix="/api/meetings", tags=["meetings"])

TAG_COLORS = ["#635BFF", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899", "#8B5CF6", "#14B8A6"]


def _get_or_create_tags(db: Session, tag_names: List[str]) -> List[Tag]:
    tags: List[Tag] = []
    seen = set()
    for raw in tag_names:
        name = raw.strip()
        if not name or name.lower() in seen:
            continue
        seen.add(name.lower())
        existing = db.query(Tag).filter(Tag.name.ilike(name)).first()
        if existing:
            tags.append(existing)
        else:
            color = TAG_COLORS[abs(hash(name.lower())) % len(TAG_COLORS)]
            tag = Tag(name=name, color=color)
            db.add(tag)
            db.flush()
            tags.append(tag)
    return tags


def _serialize_meeting_card(m: Meeting) -> MeetingSummaryCard:
    completed = sum(1 for a in m.action_items if a.is_completed)
    return MeetingSummaryCard(
        id=m.id,
        title=m.title,
        description=m.description,
        meeting_date=m.meeting_date,
        duration_seconds=m.duration_seconds,
        platform=m.platform,
        host_name=m.host_name,
        is_starred=m.is_starred,
        summary_overview=m.summary_overview,
        keywords=m.keywords or [],
        participants=m.participants,
        tags=[TagOut(id=t.id, name=t.name, color=t.color) for t in m.tags],
        action_items_count=len(m.action_items),
        action_items_completed=completed,
        segments_count=len(m.segments),
        annotations_count=len(m.annotations),
        created_at=m.created_at,
    )


def _serialize_meeting_detail(m: Meeting) -> MeetingDetail:
    seg_map = {s.id: s for s in m.segments}
    annotations_out = []
    for ann in m.annotations:
        seg = seg_map.get(ann.segment_id)
        annotations_out.append(
            AnnotationOut(
                id=ann.id,
                meeting_id=ann.meeting_id,
                segment_id=ann.segment_id,
                kind=ann.kind,
                author_name=ann.author_name,
                title=ann.title,
                content=ann.content,
                created_at=ann.created_at,
                meeting_title=m.title,
                speaker_name=seg.speaker_name if seg else None,
                segment_text=seg.text if seg else None,
                start_time=seg.start_time if seg else None,
                end_time=seg.end_time if seg else None,
            )
        )
    return MeetingDetail(
        id=m.id,
        title=m.title,
        description=m.description,
        meeting_date=m.meeting_date,
        duration_seconds=m.duration_seconds,
        platform=m.platform,
        host_name=m.host_name,
        is_starred=m.is_starred,
        summary_overview=m.summary_overview,
        summary_bullets=m.summary_bullets or [],
        keywords=m.keywords or [],
        sentiment_positive=m.sentiment_positive,
        sentiment_neutral=m.sentiment_neutral,
        sentiment_negative=m.sentiment_negative,
        participants=m.participants,
        segments=m.segments,
        chapters=m.chapters,
        action_items=m.action_items,
        tags=[TagOut(id=t.id, name=t.name, color=t.color) for t in m.tags],
        annotations=annotations_out,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


def _create_meeting_from_segments(
    db: Session,
    title: str,
    description: str,
    meeting_date: Optional[datetime],
    platform: str,
    host_name: str,
    participant_names: List[str],
    tag_names: List[str],
    raw_segments: List[Dict],
) -> Meeting:
    analysis = analyze_meeting_transcript(title, raw_segments)
    enriched_segments = analysis["enriched_segments"]

    # Calculate total duration
    duration_seconds = int(max((s["end_time"] for s in enriched_segments), default=0))

    # Build participant list from explicit names + speakers in transcript
    speaker_stats: Dict[str, Dict] = {}
    for name in participant_names:
        clean = name.strip()
        if clean and clean not in speaker_stats:
            speaker_stats[clean] = {"talk_time": 0.0, "words": 0}

    for seg in enriched_segments:
        sp = seg["speaker_name"]
        if sp not in speaker_stats:
            speaker_stats[sp] = {"talk_time": 0.0, "words": 0}
        speaker_stats[sp]["talk_time"] += max(1.0, seg["end_time"] - seg["start_time"])
        speaker_stats[sp]["words"] += len(seg["text"].split())

    if not speaker_stats:
        speaker_stats[host_name] = {"talk_time": 0.0, "words": 0}

    meeting = Meeting(
        title=title.strip(),
        description=description.strip(),
        meeting_date=meeting_date or datetime.now(timezone.utc),
        duration_seconds=duration_seconds,
        platform=platform or "upload",
        host_name=host_name or "Vivek",
        summary_overview=analysis["summary_overview"],
        summary_bullets=analysis["summary_bullets"],
        keywords=analysis["keywords"],
        sentiment_positive=analysis["sentiment_positive"],
        sentiment_neutral=analysis["sentiment_neutral"],
        sentiment_negative=analysis["sentiment_negative"],
    )
    meeting.tags = _get_or_create_tags(db, tag_names)
    db.add(meeting)
    db.flush()

    participant_map: Dict[str, Participant] = {}
    for idx, (name, stats) in enumerate(speaker_stats.items()):
        slug = name.lower().replace(" ", ".")
        p = Participant(
            meeting_id=meeting.id,
            name=name,
            email=f"{slug}@company.com",
            avatar_color=AVATAR_PALETTE[idx % len(AVATAR_PALETTE)],
            talk_time_seconds=round(stats["talk_time"], 1),
            word_count=stats["words"],
        )
        db.add(p)
        db.flush()
        participant_map[name] = p

    for seg in enriched_segments:
        p = participant_map.get(seg["speaker_name"])
        db.add(
            TranscriptSegment(
                meeting_id=meeting.id,
                participant_id=p.id if p else None,
                speaker_name=seg["speaker_name"],
                start_time=seg["start_time"],
                end_time=seg["end_time"],
                text=seg["text"],
                sentiment=seg["sentiment"],
                is_question=seg["is_question"],
                order_index=seg["order_index"],
            )
        )

    for ch in analysis["chapters"]:
        db.add(
            Chapter(
                meeting_id=meeting.id,
                title=ch["title"],
                summary=ch["summary"],
                start_time=ch["start_time"],
                end_time=ch["end_time"],
                order_index=ch["order_index"],
            )
        )

    for ai in analysis["action_items"]:
        db.add(
            ActionItem(
                meeting_id=meeting.id,
                text=ai["text"],
                assignee=ai["assignee"],
                due_date=ai["due_date"],
                priority=ai["priority"],
                source_timestamp=ai["source_timestamp"],
            )
        )

    db.commit()
    return (
        db.query(Meeting)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.segments),
            selectinload(Meeting.chapters),
            selectinload(Meeting.action_items),
            selectinload(Meeting.tags),
            selectinload(Meeting.annotations),
        )
        .filter(Meeting.id == meeting.id)
        .first()
    )


@router.get("/stats", response_model=WorkspaceStats)
def get_workspace_stats(db: Session = Depends(get_db)):
    meetings = db.query(Meeting).all()
    open_tasks = db.query(ActionItem).filter(ActionItem.is_completed == False).count()
    soundbites = db.query(Annotation).filter(Annotation.kind.in_(["soundbite", "highlight"])).count()
    return WorkspaceStats(
        total_meetings=len(meetings),
        total_duration_seconds=sum(m.duration_seconds for m in meetings),
        open_action_items=open_tasks,
        total_soundbites=soundbites,
    )


@router.get("", response_model=List[MeetingSummaryCard])
def list_meetings(
    search: Optional[str] = Query(None),
    participant: Optional[str] = Query(None),
    tag: Optional[str] = Query(None),
    platform: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    starred: Optional[bool] = Query(None),
    sort: str = Query("newest"),  # newest | oldest | longest
    db: Session = Depends(get_db),
):
    query = db.query(Meeting).options(
        selectinload(Meeting.participants),
        selectinload(Meeting.tags),
        selectinload(Meeting.action_items),
        selectinload(Meeting.segments),
        selectinload(Meeting.annotations),
    )

    if starred is True:
        query = query.filter(Meeting.is_starred == True)
    if platform:
        query = query.filter(Meeting.platform == platform)
    def _parse_filter_dt(val: str) -> Optional[datetime]:
        try:
            cleaned = val.strip().replace("Z", "+00:00")
            # Handle '+' decoded as space in query params (e.g. '2026-12-10T10:00:00 00:00')
            if " " in cleaned and cleaned.count(":") >= 3:
                cleaned = cleaned.replace(" ", "+", 1)
            dt = datetime.fromisoformat(cleaned)
            return dt.replace(tzinfo=None)
        except ValueError:
            return None

    if date_from:
        dt_from = _parse_filter_dt(date_from)
        if dt_from is not None:
            query = query.filter(Meeting.meeting_date >= dt_from)
    if date_to:
        dt_to = _parse_filter_dt(date_to)
        if dt_to is not None:
            query = query.filter(Meeting.meeting_date <= dt_to)

    if sort == "oldest":
        query = query.order_by(asc(Meeting.meeting_date))
    elif sort == "longest":
        query = query.order_by(desc(Meeting.duration_seconds))
    else:
        query = query.order_by(desc(Meeting.meeting_date))

    meetings = query.all()

    # In-memory refinement for participant / tag / search across summary + transcript
    if participant:
        p_low = participant.lower().strip()
        meetings = [
            m for m in meetings
            if any(p_low in p.name.lower() for p in m.participants) or p_low in m.host_name.lower()
        ]
    if tag:
        t_low = tag.lower().strip()
        meetings = [m for m in meetings if any(t.name.lower() == t_low for t in m.tags)]
    if search:
        q = search.lower().strip()
        meetings = [
            m for m in meetings
            if q in m.title.lower()
            or q in m.summary_overview.lower()
            or any(q in p.name.lower() for p in m.participants)
            or any(q in k.lower() for k in (m.keywords or []))
            or any(q in s.text.lower() for s in m.segments)
        ]

    return [_serialize_meeting_card(m) for m in meetings]


@router.get("/{meeting_id}", response_model=MeetingDetail)
def get_meeting(meeting_id: str, db: Session = Depends(get_db)):
    meeting = (
        db.query(Meeting)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.segments),
            selectinload(Meeting.chapters),
            selectinload(Meeting.action_items),
            selectinload(Meeting.tags),
            selectinload(Meeting.annotations),
        )
        .filter(Meeting.id == meeting_id)
        .first()
    )
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return _serialize_meeting_detail(meeting)


@router.post("", response_model=MeetingDetail, status_code=201)
def create_meeting(payload: MeetingCreate, db: Session = Depends(get_db)):
    raw_segments: List[Dict] = []
    if payload.segments:
        raw_segments = [s.model_dump() for s in payload.segments]
    elif payload.raw_transcript:
        raw_segments = parse_transcript_content(
            payload.raw_transcript, default_speakers=payload.participants or None
        )
    else:
        # Provide a clean starter segment if created purely via metadata form
        speaker = payload.participants[0] if payload.participants else payload.host_name
        raw_segments = [
            {
                "speaker_name": speaker,
                "start_time": 0.0,
                "end_time": 12.0,
                "text": payload.description or f"Kickoff notes for {payload.title}.",
            }
        ]

    meeting = _create_meeting_from_segments(
        db=db,
        title=payload.title,
        description=payload.description,
        meeting_date=payload.meeting_date,
        platform=payload.platform,
        host_name=payload.host_name,
        participant_names=payload.participants,
        tag_names=payload.tags,
        raw_segments=raw_segments,
    )
    return _serialize_meeting_detail(meeting)


@router.post("/upload", response_model=MeetingDetail, status_code=201)
async def upload_meeting_transcript(
    file: UploadFile = File(...),
    title: str = Form(...),
    description: str = Form(""),
    platform: str = Form("upload"),
    host_name: str = Form("Vivek"),
    participants: str = Form(""),
    tags: str = Form(""),
    db: Session = Depends(get_db),
):
    content_bytes = await file.read()
    try:
        text = content_bytes.decode("utf-8")
    except UnicodeDecodeError:
        text = content_bytes.decode("latin-1", errors="ignore")

    participant_list = [p.strip() for p in participants.split(",") if p.strip()]
    tag_list = [t.strip() for t in tags.split(",") if t.strip()]

    raw_segments = parse_transcript_content(
        text, filename=file.filename, default_speakers=participant_list or None
    )
    if not raw_segments:
        raise HTTPException(status_code=400, detail="Could not parse any transcript lines from the uploaded file.")

    meeting = _create_meeting_from_segments(
        db=db,
        title=title,
        description=description,
        meeting_date=datetime.now(timezone.utc),
        platform=platform,
        host_name=host_name,
        participant_names=participant_list,
        tag_names=tag_list,
        raw_segments=raw_segments,
    )
    return _serialize_meeting_detail(meeting)


@router.patch("/{meeting_id}", response_model=MeetingDetail)
def update_meeting(meeting_id: str, payload: MeetingUpdate, db: Session = Depends(get_db)):
    meeting = (
        db.query(Meeting)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.segments),
            selectinload(Meeting.chapters),
            selectinload(Meeting.action_items),
            selectinload(Meeting.tags),
            selectinload(Meeting.annotations),
        )
        .filter(Meeting.id == meeting_id)
        .first()
    )
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    if payload.title is not None:
        meeting.title = payload.title.strip()
    if payload.description is not None:
        meeting.description = payload.description.strip()
    if payload.meeting_date is not None:
        meeting.meeting_date = payload.meeting_date
    if payload.platform is not None:
        meeting.platform = payload.platform
    if payload.host_name is not None:
        meeting.host_name = payload.host_name.strip()
    if payload.is_starred is not None:
        meeting.is_starred = payload.is_starred
    if payload.summary_overview is not None:
        meeting.summary_overview = payload.summary_overview.strip()
    if payload.tags is not None:
        meeting.tags = _get_or_create_tags(db, payload.tags)
    if payload.participants is not None:
        existing_by_name = {p.name.lower(): p for p in meeting.participants}
        desired = [name.strip() for name in payload.participants if name.strip()]
        desired_lower = {n.lower() for n in desired}
        # Remove participants no longer listed
        for p in list(meeting.participants):
            if p.name.lower() not in desired_lower:
                db.delete(p)
        # Add newly listed participants
        for idx, name in enumerate(desired):
            if name.lower() not in existing_by_name:
                slug = name.lower().replace(" ", ".")
                db.add(
                    Participant(
                        meeting_id=meeting.id,
                        name=name,
                        email=f"{slug}@company.com",
                        avatar_color=AVATAR_PALETTE[(len(existing_by_name) + idx) % len(AVATAR_PALETTE)],
                    )
                )

    meeting.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(meeting)
    return _serialize_meeting_detail(meeting)


@router.delete("/{meeting_id}", status_code=204)
def delete_meeting(meeting_id: str, db: Session = Depends(get_db)):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    db.delete(meeting)
    db.commit()
    return None


@router.get("/{meeting_id}/export")
def export_meeting(
    meeting_id: str,
    format: str = Query("md", pattern="^(md|txt)$"),
    db: Session = Depends(get_db),
):
    meeting = (
        db.query(Meeting)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.segments),
            selectinload(Meeting.chapters),
            selectinload(Meeting.action_items),
        )
        .filter(Meeting.id == meeting_id)
        .first()
    )
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    slug = (
        "".join(c for c in meeting.title if c.isascii() and (c.isalnum() or c in "-_ "))
        .strip()
        .replace(" ", "_")
        or "meeting"
    )
    if format == "txt":
        content = export_meeting_text(meeting)
        return PlainTextResponse(
            content,
            media_type="text/plain; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{slug}.txt"'},
        )
    content = export_meeting_markdown(meeting)
    return PlainTextResponse(
        content,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{slug}.md"'},
    )


@router.post("/{meeting_id}/regenerate", response_model=MeetingDetail)
def regenerate_meeting_ai_notes(meeting_id: str, db: Session = Depends(get_db)):
    meeting = (
        db.query(Meeting)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.segments),
            selectinload(Meeting.chapters),
            selectinload(Meeting.action_items),
            selectinload(Meeting.tags),
            selectinload(Meeting.annotations),
        )
        .filter(Meeting.id == meeting_id)
        .first()
    )
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    raw_segments = [
        {
            "speaker_name": s.speaker_name,
            "start_time": s.start_time,
            "end_time": s.end_time,
            "text": s.text,
        }
        for s in meeting.segments
    ]
    analysis = analyze_meeting_transcript(meeting.title, raw_segments)

    meeting.summary_overview = analysis["summary_overview"]
    meeting.summary_bullets = analysis["summary_bullets"]
    meeting.keywords = analysis["keywords"]
    meeting.sentiment_positive = analysis["sentiment_positive"]
    meeting.sentiment_neutral = analysis["sentiment_neutral"]
    meeting.sentiment_negative = analysis["sentiment_negative"]
    meeting.updated_at = datetime.now(timezone.utc)

    # Replace chapters and action items with freshly generated AI notes
    for ch in list(meeting.chapters):
        db.delete(ch)
    for ai in list(meeting.action_items):
        db.delete(ai)
    db.flush()

    for ch in analysis["chapters"]:
        db.add(
            Chapter(
                meeting_id=meeting.id,
                title=ch["title"],
                summary=ch["summary"],
                start_time=ch["start_time"],
                end_time=ch["end_time"],
                order_index=ch["order_index"],
            )
        )
    for ai in analysis["action_items"]:
        db.add(
            ActionItem(
                meeting_id=meeting.id,
                text=ai["text"],
                assignee=ai["assignee"],
                due_date=ai["due_date"],
                priority=ai["priority"],
                source_timestamp=ai["source_timestamp"],
            )
        )

    db.commit()
    db.refresh(meeting)
    return _serialize_meeting_detail(meeting)


@router.post("/{meeting_id}/ask", response_model=AskQuestionResponse)
def ask_meeting_question(
    meeting_id: str,
    payload: AskQuestionRequest,
    db: Session = Depends(get_db),
):
    meeting = (
        db.query(Meeting)
        .options(
            selectinload(Meeting.segments),
            selectinload(Meeting.action_items),
        )
        .filter(Meeting.id == meeting_id)
        .first()
    )
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    segments_data = [
        {
            "id": s.id,
            "speaker_name": s.speaker_name,
            "start_time": s.start_time,
            "text": s.text,
            "sentiment": s.sentiment,
            "is_question": s.is_question,
        }
        for s in meeting.segments
    ]
    action_data = [
        {"assignee": a.assignee, "text": a.text, "is_completed": a.is_completed}
        for a in meeting.action_items
    ]
    answer, citations = answer_question_from_meeting(
        question=payload.question,
        title=meeting.title,
        summary_overview=meeting.summary_overview,
        action_items=action_data,
        segments=segments_data,
    )
    return AskQuestionResponse(answer=answer, citations=citations)
