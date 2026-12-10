export interface Tag {
  id: string;
  name: string;
  color: string;
  meeting_count?: number;
}

export interface Participant {
  id: string;
  name: string;
  email: string;
  avatar_color: string;
  talk_time_seconds: number;
  word_count: number;
}

export interface TranscriptSegment {
  id: string;
  participant_id: string | null;
  speaker_name: string;
  start_time: number;
  end_time: number;
  text: string;
  sentiment: "positive" | "neutral" | "negative" | string;
  is_question: boolean;
  order_index: number;
}

export interface Chapter {
  id: string;
  title: string;
  summary: string;
  start_time: number;
  end_time: number;
  order_index: number;
}

export interface ActionItem {
  id: string;
  meeting_id: string;
  text: string;
  assignee: string;
  due_date: string;
  is_completed: boolean;
  priority: "low" | "medium" | "high" | string;
  source_timestamp: number | null;
  created_at: string;
}

export interface Annotation {
  id: string;
  meeting_id: string;
  segment_id: string;
  kind: "comment" | "highlight" | "soundbite" | string;
  author_name: string;
  title: string;
  content: string;
  created_at: string;
  meeting_title?: string | null;
  speaker_name?: string | null;
  segment_text?: string | null;
  start_time?: number | null;
  end_time?: number | null;
}

export interface MeetingSummaryCard {
  id: string;
  title: string;
  description: string;
  meeting_date: string;
  duration_seconds: number;
  platform: "zoom" | "google_meet" | "teams" | "upload" | string;
  host_name: string;
  is_starred: boolean;
  summary_overview: string;
  keywords: string[];
  participants: Participant[];
  tags: Tag[];
  action_items_count: number;
  action_items_completed: number;
  segments_count: number;
  annotations_count: number;
  created_at: string;
}

export interface MeetingDetail {
  id: string;
  title: string;
  description: string;
  meeting_date: string;
  duration_seconds: number;
  platform: "zoom" | "google_meet" | "teams" | "upload" | string;
  host_name: string;
  is_starred: boolean;
  summary_overview: string;
  summary_bullets: string[];
  keywords: string[];
  sentiment_positive: number;
  sentiment_neutral: number;
  sentiment_negative: number;
  participants: Participant[];
  segments: TranscriptSegment[];
  chapters: Chapter[];
  action_items: ActionItem[];
  tags: Tag[];
  annotations: Annotation[];
  created_at: string;
  updated_at: string;
}

export interface Citation {
  segment_id: string;
  speaker_name: string;
  start_time: number;
  text: string;
}

export interface AskResponse {
  answer: string;
  citations: Citation[];
}

export interface SearchHit {
  meeting_id: string;
  meeting_title: string;
  meeting_date: string;
  platform: string;
  hit_type: "title" | "summary" | "transcript" | string;
  snippet: string;
  speaker_name?: string | null;
  start_time?: number | null;
  segment_id?: string | null;
}

export interface WorkspaceStats {
  total_meetings: number;
  total_duration_seconds: number;
  open_action_items: number;
  total_soundbites: number;
}
