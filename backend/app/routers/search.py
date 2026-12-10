from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Meeting
from ..schemas import SearchHit

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("", response_model=List[SearchHit])
def global_search(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    term = q.strip().lower()
    if not term:
        return []

    meetings = (
        db.query(Meeting)
        .options(selectinload(Meeting.segments))
        .order_by(desc(Meeting.meeting_date))
        .all()
    )

    hits: List[SearchHit] = []
    for m in meetings:
        if term in m.title.lower():
            hits.append(
                SearchHit(
                    meeting_id=m.id,
                    meeting_title=m.title,
                    meeting_date=m.meeting_date,
                    platform=m.platform,
                    hit_type="title",
                    snippet=m.summary_overview[:160] or m.title,
                )
            )
        elif term in (m.summary_overview or "").lower():
            hits.append(
                SearchHit(
                    meeting_id=m.id,
                    meeting_title=m.title,
                    meeting_date=m.meeting_date,
                    platform=m.platform,
                    hit_type="summary",
                    snippet=m.summary_overview[:180],
                )
            )

        seg_hits_for_meeting = 0
        for seg in m.segments:
            if term in seg.text.lower() or term in seg.speaker_name.lower():
                hits.append(
                    SearchHit(
                        meeting_id=m.id,
                        meeting_title=m.title,
                        meeting_date=m.meeting_date,
                        platform=m.platform,
                        hit_type="transcript",
                        snippet=seg.text[:200],
                        speaker_name=seg.speaker_name,
                        start_time=seg.start_time,
                        segment_id=seg.id,
                    )
                )
                seg_hits_for_meeting += 1
                if seg_hits_for_meeting >= 3:
                    break

        if len(hits) >= 30:
            break

    return hits
