from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ActionItem, Meeting
from ..schemas import ActionItemCreate, ActionItemOut, ActionItemUpdate

router = APIRouter(prefix="/api", tags=["action_items"])


@router.post("/meetings/{meeting_id}/action-items", response_model=ActionItemOut, status_code=201)
def create_action_item(meeting_id: str, payload: ActionItemCreate, db: Session = Depends(get_db)):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    item = ActionItem(
        meeting_id=meeting_id,
        text=payload.text.strip(),
        assignee=payload.assignee.strip() or "Unassigned",
        due_date=payload.due_date.strip(),
        priority=payload.priority,
        source_timestamp=payload.source_timestamp,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.patch("/action-items/{item_id}", response_model=ActionItemOut)
def update_action_item(item_id: str, payload: ActionItemUpdate, db: Session = Depends(get_db)):
    item = db.query(ActionItem).filter(ActionItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Action item not found")

    if payload.text is not None:
        item.text = payload.text.strip()
    if payload.assignee is not None:
        item.assignee = payload.assignee.strip() or "Unassigned"
    if payload.due_date is not None:
        item.due_date = payload.due_date.strip()
    if payload.is_completed is not None:
        item.is_completed = payload.is_completed
    if payload.priority is not None:
        item.priority = payload.priority

    db.commit()
    db.refresh(item)
    return item


@router.delete("/action-items/{item_id}", status_code=204)
def delete_action_item(item_id: str, db: Session = Depends(get_db)):
    item = db.query(ActionItem).filter(ActionItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Action item not found")
    db.delete(item)
    db.commit()
    return None
