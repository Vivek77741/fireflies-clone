from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import Annotation, Meeting, TranscriptSegment
from ..schemas import AnnotationCreate, AnnotationOut

router = APIRouter(prefix="/api", tags=["annotations"])


def _to_out(ann: Annotation) -> AnnotationOut:
    return AnnotationOut(
        id=ann.id,
        meeting_id=ann.meeting_id,
        segment_id=ann.segment_id,
        kind=ann.kind,
        author_name=ann.author_name,
        title=ann.title,
        content=ann.content,
        created_at=ann.created_at,
        meeting_title=ann.meeting.title if ann.meeting else None,
        speaker_name=ann.segment.speaker_name if ann.segment else None,
        segment_text=ann.segment.text if ann.segment else None,
        start_time=ann.segment.start_time if ann.segment else None,
        end_time=ann.segment.end_time if ann.segment else None,
    )


@router.get("/annotations", response_model=List[AnnotationOut])
def list_annotations(kind: Optional[str] = Query(None), db: Session = Depends(get_db)):
    query = db.query(Annotation).options(
        joinedload(Annotation.meeting), joinedload(Annotation.segment)
    )
    if kind:
        query = query.filter(Annotation.kind == kind)
    items = query.order_by(desc(Annotation.created_at)).all()
    return [_to_out(a) for a in items]


@router.post("/meetings/{meeting_id}/annotations", response_model=AnnotationOut, status_code=201)
def create_annotation(meeting_id: str, payload: AnnotationCreate, db: Session = Depends(get_db)):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    segment = (
        db.query(TranscriptSegment)
        .filter(TranscriptSegment.id == payload.segment_id, TranscriptSegment.meeting_id == meeting_id)
        .first()
    )
    if not segment:
        raise HTTPException(status_code=404, detail="Transcript segment not found")

    ann = Annotation(
        meeting_id=meeting_id,
        segment_id=payload.segment_id,
        kind=payload.kind if payload.kind in ("comment", "highlight", "soundbite") else "comment",
        author_name=payload.author_name.strip() or "Vivek",
        title=payload.title.strip() or (f"Soundbite: {segment.speaker_name}" if payload.kind == "soundbite" else ""),
        content=payload.content.strip(),
    )
    db.add(ann)
    db.commit()
    db.refresh(ann)
    ann.meeting = meeting
    ann.segment = segment
    return _to_out(ann)


@router.delete("/annotations/{annotation_id}", status_code=204)
def delete_annotation(annotation_id: str, db: Session = Depends(get_db)):
    ann = db.query(Annotation).filter(Annotation.id == annotation_id).first()
    if not ann:
        raise HTTPException(status_code=404, detail="Annotation not found")
    db.delete(ann)
    db.commit()
    return None
