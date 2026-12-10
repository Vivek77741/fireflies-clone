from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Tag
from ..schemas import TagOut

router = APIRouter(prefix="/api/tags", tags=["tags"])


@router.get("", response_model=List[TagOut])
def list_tags(db: Session = Depends(get_db)):
    tags = db.query(Tag).options(selectinload(Tag.meetings)).order_by(Tag.name).all()
    return [
        TagOut(id=t.id, name=t.name, color=t.color, meeting_count=len(t.meetings))
        for t in tags
    ]
