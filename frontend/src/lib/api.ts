import type {
  ActionItem,
  Annotation,
  AskResponse,
  MeetingDetail,
  MeetingSummaryCard,
  SearchHit,
  Tag,
  WorkspaceStats,
} from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) msg = typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail);
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface MeetingFilters {
  search?: string;
  participant?: string;
  tag?: string;
  platform?: string;
  date_from?: string;
  date_to?: string;
  starred?: boolean;
  sort?: "newest" | "oldest" | "longest";
}

export const api = {
  getStats: () => request<WorkspaceStats>("/api/meetings/stats"),

  listMeetings: (filters: MeetingFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== false) {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return request<MeetingSummaryCard[]>(`/api/meetings${qs ? `?${qs}` : ""}`);
  },

  getMeeting: (id: string) => request<MeetingDetail>(`/api/meetings/${id}`),

  createMeeting: (payload: {
    title: string;
    description?: string;
    platform?: string;
    host_name?: string;
    participants?: string[];
    tags?: string[];
    raw_transcript?: string;
  }) =>
    request<MeetingDetail>("/api/meetings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  uploadMeeting: (formData: FormData) =>
    request<MeetingDetail>("/api/meetings/upload", {
      method: "POST",
      body: formData,
    }),

  updateMeeting: (
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      platform: string;
      host_name: string;
      is_starred: boolean;
      participants: string[];
      tags: string[];
      summary_overview: string;
    }>
  ) =>
    request<MeetingDetail>(`/api/meetings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteMeeting: (id: string) =>
    request<void>(`/api/meetings/${id}`, { method: "DELETE" }),

  askMeeting: (id: string, question: string) =>
    request<AskResponse>(`/api/meetings/${id}/ask`, {
      method: "POST",
      body: JSON.stringify({ question }),
    }),

  regenerateSummary: (id: string) =>
    request<MeetingDetail>(`/api/meetings/${id}/regenerate`, {
      method: "POST",
    }),

  exportUrl: (id: string, format: "md" | "txt") =>
    `${API_BASE}/api/meetings/${id}/export?format=${format}`,

  createActionItem: (
    meetingId: string,
    payload: {
      text: string;
      assignee?: string;
      due_date?: string;
      priority?: string;
      source_timestamp?: number | null;
    }
  ) =>
    request<ActionItem>(`/api/meetings/${meetingId}/action-items`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateActionItem: (
    itemId: string,
    payload: Partial<{
      text: string;
      assignee: string;
      due_date: string;
      is_completed: boolean;
      priority: string;
    }>
  ) =>
    request<ActionItem>(`/api/action-items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteActionItem: (itemId: string) =>
    request<void>(`/api/action-items/${itemId}`, { method: "DELETE" }),

  listAnnotations: (kind?: string) =>
    request<Annotation[]>(`/api/annotations${kind ? `?kind=${kind}` : ""}`),

  createAnnotation: (
    meetingId: string,
    payload: {
      segment_id: string;
      kind: "comment" | "highlight" | "soundbite";
      author_name?: string;
      title?: string;
      content?: string;
    }
  ) =>
    request<Annotation>(`/api/meetings/${meetingId}/annotations`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteAnnotation: (annotationId: string) =>
    request<void>(`/api/annotations/${annotationId}`, { method: "DELETE" }),

  globalSearch: (q: string) =>
    request<SearchHit[]>(`/api/search?q=${encodeURIComponent(q)}`),

  listTags: () => request<Tag[]>("/api/tags"),
};
