"use client";

import React, { useState } from "react";
import {
  Bot,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Scissors,
  Send,
  Sparkles,
  Tag as TagIcon,
  Trash2,
  Highlighter,
} from "lucide-react";
import { api } from "@/lib/api";
import type { ActionItem, Citation, MeetingDetail } from "@/lib/types";
import { formatTimestamp } from "@/lib/format";
import { useToast } from "@/contexts/ToastContext";

interface SummaryNotesPanelProps {
  meeting: MeetingDetail;
  onRefresh: () => Promise<void>;
  onSeek: (time: number) => void;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}

const QUICK_PROMPTS = [
  "Summarize the key decisions",
  "List all action items and owners",
  "What blockers or risks were mentioned?",
];

function FormattedChatText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, lineIdx) => {
        if (!line.trim()) return <div key={lineIdx} className="h-1" />;
        const isBullet = /^\s*[-*•]\s+/.test(line);
        const cleanLine = isBullet ? line.replace(/^\s*[-*•]\s+/, "") : line;
        const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g);
        const rendered = parts.map((part, i) =>
          part.startsWith("**") && part.endsWith("**") ? (
            <strong key={i} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <React.Fragment key={i}>{part}</React.Fragment>
          )
        );
        if (isBullet) {
          return (
            <div key={lineIdx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
              <span>{rendered}</span>
            </div>
          );
        }
        return <p key={lineIdx}>{rendered}</p>;
      })}
    </div>
  );
}

export default function SummaryNotesPanel({
  meeting,
  onRefresh,
  onSeek,
}: SummaryNotesPanelProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"summary" | "askfred" | "annotations">("summary");
  const [regenerating, setRegenerating] = useState(false);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await api.regenerateSummary(meeting.id);
      toast("AI Summary, chapters & action items regenerated with Gemini!");
      await onRefresh();
    } catch {
      toast("Failed to regenerate AI summary", "error");
    } finally {
      setRegenerating(false);
    }
  };

  // Action item creation state
  const [newTaskText, setNewTaskText] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState(
    meeting.participants[0]?.name || "Vivek"
  );
  const [newTaskDue, setNewTaskDue] = useState("Next week");
  const [newTaskPriority, setNewTaskPriority] = useState("medium");
  const [addingTask, setAddingTask] = useState(false);

  // Action item inline editing
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editAssignee, setEditAssignee] = useState("");
  const [editDue, setEditDue] = useState("");

  // AskFred chat
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: `Hi! I'm **AskFred**. Ask me anything about "${meeting.title}" — decisions, action items, blockers, or specific quotes.`,
    },
  ]);

  const handleAddActionItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    setAddingTask(true);
    try {
      await api.createActionItem(meeting.id, {
        text: newTaskText.trim(),
        assignee: newTaskAssignee.trim() || "Unassigned",
        due_date: newTaskDue.trim(),
        priority: newTaskPriority,
      });
      setNewTaskText("");
      toast("Action item added");
      await onRefresh();
    } catch {
      toast("Failed to add action item", "error");
    } finally {
      setAddingTask(false);
    }
  };

  const toggleActionItem = async (item: ActionItem) => {
    try {
      await api.updateActionItem(item.id, { is_completed: !item.is_completed });
      await onRefresh();
    } catch {
      toast("Failed to update action item", "error");
    }
  };

  const startEditItem = (item: ActionItem) => {
    setEditingItemId(item.id);
    setEditText(item.text);
    setEditAssignee(item.assignee);
    setEditDue(item.due_date);
  };

  const saveEditItem = async (itemId: string) => {
    if (!editText.trim()) return;
    try {
      await api.updateActionItem(itemId, {
        text: editText.trim(),
        assignee: editAssignee.trim() || "Unassigned",
        due_date: editDue.trim(),
      });
      setEditingItemId(null);
      toast("Action item updated");
      await onRefresh();
    } catch {
      toast("Failed to update action item", "error");
    }
  };

  const deleteActionItem = async (itemId: string) => {
    try {
      await api.deleteActionItem(itemId);
      toast("Action item removed");
      await onRefresh();
    } catch {
      toast("Failed to delete action item", "error");
    }
  };

  const deleteAnnotation = async (annId: string) => {
    try {
      await api.deleteAnnotation(annId);
      toast("Note removed");
      await onRefresh();
    } catch {
      toast("Failed to remove note", "error");
    }
  };

  const sendQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || asking) return;
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setQuestion("");
    setAsking(true);
    try {
      const res = await api.askMeeting(meeting.id, trimmed);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.answer, citations: res.citations },
      ]);
    } catch {
      toast("AskFred could not answer right now", "error");
    } finally {
      setAsking(false);
    }
  };

  return (
    <section className="flex h-full flex-col overflow-hidden border-r border-slate-200/80 bg-[#FAFBFD] dark:border-slate-800 dark:bg-[#0F121D]">
      {/* Panel Tabs */}
      <div className="no-print flex shrink-0 items-center gap-1 border-b border-slate-200/80 bg-white px-4 pt-3 dark:border-slate-800 dark:bg-[#121521]">
        {[
          { id: "summary", label: "AI Super Summary", icon: Sparkles },
          { id: "askfred", label: "AskFred AI", icon: Bot },
          {
            id: "annotations",
            label: `Notes & Clips (${meeting.annotations.length})`,
            icon: Scissors,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as "summary" | "askfred" | "annotations")}
              className={`flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-semibold transition ${
                active
                  ? "border-[#635BFF] text-[#635BFF] dark:text-[#A5A0FF]"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-5">
        {activeTab === "summary" && (
          <div className="space-y-5">
            {/* Keywords */}
            {meeting.keywords.length > 0 && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141724]">
                <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <TagIcon className="h-3.5 w-3.5 text-[#635BFF]" />
                  Keywords &amp; Topics
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {meeting.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-lg bg-[#635BFF]/8 px-2.5 py-1 text-xs font-medium text-[#635BFF] dark:bg-[#635BFF]/20 dark:text-[#B4B0FF]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Overview */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141724]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Sparkles className="h-4 w-4 text-[#635BFF]" />
                  Meeting Overview
                </h3>
                <button
                  onClick={handleRegenerate}
                  disabled={regenerating}
                  className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-[#635BFF] hover:text-[#635BFF] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <RefreshCw className={`h-3 w-3 ${regenerating ? "animate-spin" : ""}`} />
                  {regenerating ? "Regenerating..." : "Regenerate with Gemini"}
                </button>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {meeting.summary_overview}
              </p>

              {meeting.summary_bullets.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Shorthand Bullet Notes
                  </h4>
                  <ul className="mt-2.5 space-y-2">
                    {meeting.summary_bullets.map((b, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#635BFF]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Action Items CRUD */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141724]">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <CheckSquare className="h-4 w-4 text-emerald-500" />
                  Action Items
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {meeting.action_items.filter((a) => a.is_completed).length}/
                    {meeting.action_items.length}
                  </span>
                </h3>
              </div>

              <div className="mt-3.5 space-y-2">
                {meeting.action_items.map((item) => (
                  <div
                    key={item.id}
                    className={`group rounded-xl border p-3 transition ${
                      item.is_completed
                        ? "border-slate-100 bg-slate-50/70 dark:border-slate-800/60 dark:bg-slate-900/30"
                        : "border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#171A27]"
                    }`}
                  >
                    {editingItemId === item.id ? (
                      <div className="space-y-2">
                        <input
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <div className="flex flex-wrap gap-2">
                          <input
                            value={editAssignee}
                            onChange={(e) => setEditAssignee(e.target.value)}
                            placeholder="Assignee"
                            className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                          <input
                            value={editDue}
                            onChange={(e) => setEditDue(e.target.value)}
                            placeholder="Due date"
                            className="w-32 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                          <button
                            onClick={() => saveEditItem(item.id)}
                            className="rounded-lg bg-[#635BFF] px-3 py-1 text-xs font-semibold text-white"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingItemId(null)}
                            className="rounded-lg px-2 py-1 text-xs text-slate-500"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => toggleActionItem(item)}
                          className="mt-0.5 shrink-0 text-slate-400 transition hover:text-emerald-500"
                        >
                          {item.is_completed ? (
                            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
                          ) : (
                            <Circle className="h-4.5 w-4.5" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm ${
                              item.is_completed
                                ? "text-slate-400 line-through"
                                : "text-slate-800 dark:text-slate-100"
                            }`}
                          >
                            {item.text}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                              {item.assignee}
                            </span>
                            {item.due_date && (
                              <span className="text-slate-400">Due: {item.due_date}</span>
                            )}
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                item.priority === "high"
                                  ? "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300"
                                  : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                              }`}
                            >
                              {item.priority}
                            </span>
                            {item.source_timestamp != null && (
                              <button
                                onClick={() => onSeek(item.source_timestamp!)}
                                className="inline-flex items-center gap-0.5 rounded bg-[#635BFF]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#635BFF] hover:bg-[#635BFF]/20"
                              >
                                <Clock className="h-2.5 w-2.5" />
                                {formatTimestamp(item.source_timestamp)}
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="no-print flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                          <button
                            onClick={() => startEditItem(item)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#635BFF] dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => deleteActionItem(item.id)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Add New Action Item Form */}
              <form
                onSubmit={handleAddActionItem}
                className="no-print mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800"
              >
                <input
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  placeholder="Add a new action item..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={newTaskAssignee}
                    onChange={(e) => setNewTaskAssignee(e.target.value)}
                    placeholder="Assignee"
                    className="min-w-[120px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <input
                    value={newTaskDue}
                    onChange={(e) => setNewTaskDue(e.target.value)}
                    placeholder="Due (e.g., Friday)"
                    className="w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                  <button
                    type="submit"
                    disabled={addingTask || !newTaskText.trim()}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#635BFF] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#5249F5] disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {activeTab === "askfred" && (
          <div className="flex h-full flex-col">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  onClick={() => sendQuestion(qp)}
                  className="rounded-full border border-[#635BFF]/30 bg-[#635BFF]/5 px-3 py-1 text-xs font-medium text-[#635BFF] transition hover:bg-[#635BFF]/15 dark:text-[#B4B0FF]"
                >
                  {qp}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl p-3.5 text-sm ${
                    msg.role === "user"
                      ? "ml-8 bg-[#635BFF] text-white"
                      : "mr-4 border border-slate-200/80 bg-white text-slate-800 dark:border-slate-800 dark:bg-[#141724] dark:text-slate-100"
                  }`}
                >
                  <FormattedChatText text={msg.content} />
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Transcript Citations
                      </p>
                      {msg.citations.map((c) => (
                        <button
                          key={c.segment_id}
                          onClick={() => onSeek(c.start_time)}
                          className="flex w-full items-start gap-2 rounded-lg bg-slate-50 p-2 text-left text-xs transition hover:bg-[#635BFF]/10 dark:bg-slate-900"
                        >
                          <span className="shrink-0 rounded bg-[#635BFF]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#635BFF]">
                            {formatTimestamp(c.start_time)}
                          </span>
                          <span className="line-clamp-2 text-slate-600 dark:text-slate-300">
                            <strong className="text-slate-800 dark:text-slate-100">
                              {c.speaker_name}:
                            </strong>{" "}
                            {c.text}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {asking && (
                <div className="mr-4 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs text-slate-400 dark:border-slate-800 dark:bg-[#141724]">
                  AskFred is scanning the transcript...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(question);
              }}
              className="mt-3 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-[#141724]"
            >
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask Fred anything about this meeting..."
                className="flex-1 bg-transparent px-2 text-sm focus:outline-none dark:text-white"
              />
              <button
                type="submit"
                disabled={asking || !question.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#635BFF] text-white transition hover:bg-[#5249F5] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {activeTab === "annotations" && (
          <div className="space-y-3">
            {meeting.annotations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-[#141724]">
                <Scissors className="mx-auto h-7 w-7 text-[#635BFF]" />
                <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-white">
                  No comments, highlights, or soundbites yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Hover over any transcript line on the right to add a comment, highlight, or create a shareable soundbite.
                </p>
              </div>
            ) : (
              meeting.annotations.map((ann) => (
                <div
                  key={ann.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141724]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {ann.kind === "soundbite" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-bold uppercase text-pink-600 dark:bg-pink-950/60 dark:text-pink-300">
                          <Scissors className="h-3 w-3" />
                          Soundbite
                        </span>
                      ) : ann.kind === "highlight" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                          <Highlighter className="h-3 w-3" />
                          Highlight
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-[#635BFF] dark:bg-indigo-950/60 dark:text-indigo-300">
                          <MessageSquare className="h-3 w-3" />
                          Comment
                        </span>
                      )}
                      {ann.start_time != null && (
                        <button
                          onClick={() => onSeek(ann.start_time!)}
                          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#635BFF] hover:bg-[#635BFF]/15 dark:bg-slate-800"
                        >
                          {formatTimestamp(ann.start_time)}
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => deleteAnnotation(ann.id)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {ann.title && (
                    <h4 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                      {ann.title}
                    </h4>
                  )}
                  {ann.content && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{ann.content}</p>
                  )}
                  {ann.segment_text && (
                    <blockquote className="mt-2.5 border-l-2 border-[#635BFF]/40 pl-3 text-xs italic text-slate-500 dark:text-slate-400">
                      &ldquo;{ann.segment_text}&rdquo; — {ann.speaker_name}
                    </blockquote>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </section>
  );
}
