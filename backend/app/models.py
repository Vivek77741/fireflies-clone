import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Table,
    Text,
)
from sqlalchemy.orm import relationship

from .database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


meeting_tags = Table(
    "meeting_tags",
    Base.metadata,
    Column("meeting_id", String(36), ForeignKey("meetings.id", ondelete="CASCADE"), primary_key=True),
    Column("tag_id", String(36), ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True),
)


class Meeting(Base):
    __tablename__ = "meetings"

    id = Column(String(36), primary_key=True, default=_uuid)
    title = Column(String(255), nullable=False, index=True)
    description = Column(Text, default="", nullable=False)
    meeting_date = Column(DateTime(timezone=True), default=_utcnow, nullable=False, index=True)
    duration_seconds = Column(Integer, default=0, nullable=False)
    platform = Column(String(32), default="zoom", nullable=False)  # zoom | google_meet | teams | upload
    host_name = Column(String(120), default="Vivek", nullable=False)
    is_starred = Column(Boolean, default=False, nullable=False)

    summary_overview = Column(Text, default="", nullable=False)
    summary_bullets = Column(JSON, default=list, nullable=False)
    keywords = Column(JSON, default=list, nullable=False)

    sentiment_positive = Column(Float, default=65.0, nullable=False)
    sentiment_neutral = Column(Float, default=25.0, nullable=False)
    sentiment_negative = Column(Float, default=10.0, nullable=False)

    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    participants = relationship(
        "Participant", back_populates="meeting", cascade="all, delete-orphan", passive_deletes=True
    )
    segments = relationship(
        "TranscriptSegment",
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="TranscriptSegment.order_index",
    )
    chapters = relationship(
        "Chapter",
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Chapter.order_index",
    )
    action_items = relationship(
        "ActionItem",
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ActionItem.created_at",
    )
    annotations = relationship(
        "Annotation",
        back_populates="meeting",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Annotation.created_at",
    )
    tags = relationship("Tag", secondary=meeting_tags, back_populates="meetings")


class Participant(Base):
    __tablename__ = "participants"

    id = Column(String(36), primary_key=True, default=_uuid)
    meeting_id = Column(String(36), ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False, index=True)
    email = Column(String(200), default="", nullable=False)
    avatar_color = Column(String(20), default="#635BFF", nullable=False)
    talk_time_seconds = Column(Float, default=0.0, nullable=False)
    word_count = Column(Integer, default=0, nullable=False)

    meeting = relationship("Meeting", back_populates="participants")
    segments = relationship("TranscriptSegment", back_populates="participant")


class TranscriptSegment(Base):
    __tablename__ = "transcript_segments"
    __table_args__ = (
        Index("ix_segments_meeting_order", "meeting_id", "order_index"),
    )

    id = Column(String(36), primary_key=True, default=_uuid)
    meeting_id = Column(String(36), ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    participant_id = Column(String(36), ForeignKey("participants.id", ondelete="SET NULL"), nullable=True)
    speaker_name = Column(String(120), nullable=False)
    start_time = Column(Float, default=0.0, nullable=False)
    end_time = Column(Float, default=0.0, nullable=False)
    text = Column(Text, nullable=False)
    sentiment = Column(String(16), default="neutral", nullable=False)  # positive | neutral | negative
    is_question = Column(Boolean, default=False, nullable=False)
    order_index = Column(Integer, default=0, nullable=False)

    meeting = relationship("Meeting", back_populates="segments")
    participant = relationship("Participant", back_populates="segments")
    annotations = relationship(
        "Annotation", back_populates="segment", cascade="all, delete-orphan", passive_deletes=True
    )


class Chapter(Base):
    __tablename__ = "chapters"

    id = Column(String(36), primary_key=True, default=_uuid)
    meeting_id = Column(String(36), ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    summary = Column(Text, default="", nullable=False)
    start_time = Column(Float, default=0.0, nullable=False)
    end_time = Column(Float, default=0.0, nullable=False)
    order_index = Column(Integer, default=0, nullable=False)

    meeting = relationship("Meeting", back_populates="chapters")


class ActionItem(Base):
    __tablename__ = "action_items"

    id = Column(String(36), primary_key=True, default=_uuid)
    meeting_id = Column(String(36), ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    text = Column(Text, nullable=False)
    assignee = Column(String(120), default="Unassigned", nullable=False)
    due_date = Column(String(40), default="", nullable=False)
    is_completed = Column(Boolean, default=False, nullable=False)
    priority = Column(String(16), default="medium", nullable=False)  # low | medium | high
    source_timestamp = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    meeting = relationship("Meeting", back_populates="action_items")


class Tag(Base):
    __tablename__ = "tags"

    id = Column(String(36), primary_key=True, default=_uuid)
    name = Column(String(64), unique=True, nullable=False, index=True)
    color = Column(String(20), default="#635BFF", nullable=False)

    meetings = relationship("Meeting", secondary=meeting_tags, back_populates="tags")


class Annotation(Base):
    __tablename__ = "annotations"

    id = Column(String(36), primary_key=True, default=_uuid)
    meeting_id = Column(String(36), ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    segment_id = Column(String(36), ForeignKey("transcript_segments.id", ondelete="CASCADE"), nullable=False, index=True)
    kind = Column(String(20), default="comment", nullable=False)  # comment | highlight | soundbite
    author_name = Column(String(120), default="Vivek", nullable=False)
    title = Column(String(200), default="", nullable=False)
    content = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    meeting = relationship("Meeting", back_populates="annotations")
    segment = relationship("TranscriptSegment", back_populates="annotations")
