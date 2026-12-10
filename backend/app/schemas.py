from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class TagOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    color: str
    meeting_count: int = 0


class ParticipantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str = ""
    avatar_color: str
    talk_time_seconds: float
    word_count: int


class TranscriptSegmentIn(BaseModel):
    speaker_name: str
    start_time: float = 0.0
    end_time: float = 0.0
    text: str


class TranscriptSegmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    participant_id: Optional[str] = None
    speaker_name: str
    start_time: float
    end_time: float
    text: str
    sentiment: str
    is_question: bool
    order_index: int


class ChapterOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    summary: str
    start_time: float
    end_time: float
    order_index: int


class ActionItemCreate(BaseModel):
    text: str = Field(..., min_length=1)
    assignee: str = "Unassigned"
    due_date: str = ""
    priority: str = "medium"
    source_timestamp: Optional[float] = None


class ActionItemUpdate(BaseModel):
    text: Optional[str] = None
    assignee: Optional[str] = None
    due_date: Optional[str] = None
    is_completed: Optional[bool] = None
    priority: Optional[str] = None


class ActionItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    meeting_id: str
    text: str
    assignee: str
    due_date: str
    is_completed: bool
    priority: str
    source_timestamp: Optional[float] = None
    created_at: datetime


class AnnotationCreate(BaseModel):
    segment_id: str
    kind: str = "comment"  # comment | highlight | soundbite
    author_name: str = "Vivek"
    title: str = ""
    content: str = ""


class AnnotationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    meeting_id: str
    segment_id: str
    kind: str
    author_name: str
    title: str
    content: str
    created_at: datetime
    # Enriched fields for Soundbites / Highlights library
    meeting_title: Optional[str] = None
    speaker_name: Optional[str] = None
    segment_text: Optional[str] = None
    start_time: Optional[float] = None
    end_time: Optional[float] = None


class MeetingCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str = ""
    meeting_date: Optional[datetime] = None
    platform: str = "upload"
    host_name: str = "Vivek"
    participants: List[str] = Field(default_factory=list)
    tags: List[str] = Field(default_factory=list)
    raw_transcript: Optional[str] = None
    segments: Optional[List[TranscriptSegmentIn]] = None


class MeetingUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    meeting_date: Optional[datetime] = None
    platform: Optional[str] = None
    host_name: Optional[str] = None
    is_starred: Optional[bool] = None
    participants: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    summary_overview: Optional[str] = None


class MeetingSummaryCard(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    meeting_date: datetime
    duration_seconds: int
    platform: str
    host_name: str
    is_starred: bool
    summary_overview: str
    keywords: List[str]
    participants: List[ParticipantOut]
    tags: List[TagOut]
    action_items_count: int = 0
    action_items_completed: int = 0
    segments_count: int = 0
    annotations_count: int = 0
    created_at: datetime


class MeetingDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    meeting_date: datetime
    duration_seconds: int
    platform: str
    host_name: str
    is_starred: bool
    summary_overview: str
    summary_bullets: List[str]
    keywords: List[str]
    sentiment_positive: float
    sentiment_neutral: float
    sentiment_negative: float
    participants: List[ParticipantOut]
    segments: List[TranscriptSegmentOut]
    chapters: List[ChapterOut]
    action_items: List[ActionItemOut]
    tags: List[TagOut]
    annotations: List[AnnotationOut]
    created_at: datetime
    updated_at: datetime


class AskQuestionRequest(BaseModel):
    question: str = Field(..., min_length=1)


class CitationOut(BaseModel):
    segment_id: str
    speaker_name: str
    start_time: float
    text: str


class AskQuestionResponse(BaseModel):
    answer: str
    citations: List[CitationOut]


class SearchHit(BaseModel):
    meeting_id: str
    meeting_title: str
    meeting_date: datetime
    platform: str
    hit_type: str  # title | summary | transcript
    snippet: str
    speaker_name: Optional[str] = None
    start_time: Optional[float] = None
    segment_id: Optional[str] = None


class WorkspaceStats(BaseModel):
    total_meetings: int
    total_duration_seconds: int
    open_action_items: int
    total_soundbites: int
