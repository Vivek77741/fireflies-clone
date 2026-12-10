"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckSquare,
  Clock,
  Filter,
  Pencil,
  Plus,
  Scissors,
  Search,
  Sparkles,
  Star,
  Trash2,
  Users,
  Video,
  ArrowUpDown,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import type { MeetingSummaryCard, Tag, WorkspaceStats } from "@/lib/types";
import {
  formatDuration,
  formatMeetingDateTime,
  getInitials,
  platformLabel,
} from "@/lib/format";
import { useToast } from "@/contexts/ToastContext";
import CreateMeetingModal from "@/components/meetings/CreateMeetingModal";
import EditMeetingModal from "@/components/meetings/EditMeetingModal";

const PLATFORM_STYLES: Record<string, string> = {
  zoom: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  google_meet: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  teams: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
  upload: "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300",
};

export default function MeetingsLibraryPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [meetings, setMeetings] = useState<MeetingSummaryCard[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [stats, setStats] = useState<WorkspaceStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [participant, setParticipant] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [starredOnly, setStarredOnly] = useState(false);
  const [sort, setSort] = useState<"newest" | "oldest" | "longest">("newest");

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<MeetingSummaryCard | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mList, tList, sData] = await Promise.all([
        api.listMeetings({
          search: search.trim() || undefined,
          participant: participant.trim() || undefined,
          tag: selectedTag || undefined,
          date_from: dateFrom || undefined,
          starred: starredOnly || undefined,
          sort,
        }),
        api.listTags(),
        api.getStats(),
      ]);
      setMeetings(mList);
      setTags(tList);
      setStats(sData);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not connect to backend API", "error");
    } finally {
      setLoading(false);
    }
  }, [search, participant, selectedTag, dateFrom, starredOnly, sort, toast]);

  useEffect(() => {
    const t = setTimeout(loadData, 160);
    return () => clearTimeout(t);
  }, [loadData]);

  const toggleStar = async (m: MeetingSummaryCard, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await api.updateMeeting(m.id, { is_starred: !m.is_starred });
      setMeetings((prev) =>
        prev.map((item) => (item.id === m.id ? { ...item, is_starred: !m.is_starred } : item))
      );
      toast(m.is_starred ? "Removed from starred" : "Added to starred");
    } catch {
      toast("Failed to update star", "error");
    }
  };

  const handleDelete = async (m: MeetingSummaryCard, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm(`Delete "${m.title}"? This removes its transcript, summary, and action items.`)) {
      return;
    }
    try {
      await api.deleteMeeting(m.id);
      toast(`Deleted "${m.title}"`);
      loadData();
    } catch {
      toast("Failed to delete meeting", "error");
    }
  };

  const hasActiveFilters = Boolean(search || participant || selectedTag || dateFrom || starredOnly);

  const clearFilters = () => {
    setSearch("");
    setParticipant("");
    setSelectedTag("");
    setDateFrom("");
    setStarredOnly(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Meetings
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Browse AI-transcribed conversations, summaries, and extracted action items.
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#635BFF]/25 transition hover:bg-[#5249F5]"
        >
          <Plus className="h-4 w-4" />
          New Meeting / Upload
        </button>
      </div>

      {/* Quick Stats Strip */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Total Meetings",
            value: stats ? String(stats.total_meetings) : "—",
            icon: Video,
            accent: "text-[#635BFF] bg-[#635BFF]/10",
          },
          {
            label: "Recorded Audio",
            value: stats ? formatDuration(stats.total_duration_seconds) : "—",
            icon: Clock,
            accent: "text-sky-600 bg-sky-500/10",
          },
          {
            label: "Open Action Items",
            value: stats ? String(stats.open_action_items) : "—",
            icon: CheckSquare,
            accent: "text-emerald-600 bg-emerald-500/10",
          },
          {
            label: "Saved Soundbites",
            value: stats ? String(stats.total_soundbites) : "—",
            icon: Scissors,
            accent: "text-pink-600 bg-pink-500/10",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141724]"
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </p>
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  {card.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141724]">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by title, keyword, or transcript..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {/* Participant Filter */}
          <div className="relative w-full sm:w-44">
            <Users className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={participant}
              onChange={(e) => setParticipant(e.target.value)}
              placeholder="Participant..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {/* Date From Filter */}
          <div className="relative w-full sm:w-40">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="Filter meetings from date"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-2.5 text-xs focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {/* Starred Toggle */}
          <button
            onClick={() => setStarredOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              starredOnly
                ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${starredOnly ? "fill-amber-400 text-amber-400" : ""}`} />
            Starred
          </button>

          {/* Sort */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "newest" | "oldest" | "longest")}
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none dark:text-slate-200"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="longest">Longest duration</option>
            </select>
          </div>
        </div>

        {/* Tag Pills */}
        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800/80">
            <span className="mr-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Filter className="h-3 w-3" />
              Topics:
            </span>
            {tags.slice(0, 10).map((t) => {
              const active = selectedTag === t.name;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTag(active ? "" : t.name)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-[#635BFF] text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  }`}
                >
                  #{t.name}
                </button>
              );
            })}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:underline"
              >
                <X className="h-3 w-3" />
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Meetings List */}
      <div className="mt-5 space-y-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#141724]"
            />
          ))
        ) : meetings.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center dark:border-slate-700 dark:bg-[#141724]">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#635BFF]/10 text-[#635BFF]">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              No meetings match your filters
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Try clearing your filters or upload a new transcript to generate AI notes instantly.
            </p>
            <div className="mt-4 flex gap-2">
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Reset Filters
                </button>
              )}
              <button
                onClick={() => setCreateOpen(true)}
                className="rounded-xl bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5249F5]"
              >
                Create Meeting
              </button>
            </div>
          </div>
        ) : (
          meetings.map((m) => (
            <Link
              key={m.id}
              href={`/meetings/${m.id}`}
              className="group block rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-[#635BFF]/40 hover:shadow-md dark:border-slate-800 dark:bg-[#141724] dark:hover:border-[#635BFF]/50"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                        PLATFORM_STYLES[m.platform] || PLATFORM_STYLES.upload
                      }`}
                    >
                      <Video className="h-3 w-3" />
                      {platformLabel(m.platform)}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatMeetingDateTime(m.meeting_date)}
                    </span>
                    <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <Clock className="h-3 w-3" />
                      {formatDuration(m.duration_seconds)}
                    </span>
                  </div>

                  <h2 className="mt-2 text-base font-bold text-slate-900 transition group-hover:text-[#635BFF] dark:text-white dark:group-hover:text-[#A5A0FF]">
                    {m.title}
                  </h2>

                  <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                    {m.summary_overview || m.description}
                  </p>

                  {/* Footer Metadata Row */}
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                    {/* Participants */}
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-2">
                        {m.participants.slice(0, 4).map((p) => (
                          <span
                            key={p.id}
                            title={p.name}
                            style={{ backgroundColor: p.avatar_color }}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white ring-2 ring-white dark:ring-[#141724]"
                          >
                            {getInitials(p.name)}
                          </span>
                        ))}
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {m.participants.map((p) => p.name).slice(0, 3).join(", ")}
                        {m.participants.length > 3 ? ` +${m.participants.length - 3}` : ""}
                      </span>
                    </div>

                    {/* Tags & Action Items */}
                    <div className="flex flex-wrap items-center gap-2">
                      {m.tags.map((t) => (
                        <span
                          key={t.id}
                          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          #{t.name}
                        </span>
                      ))}
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        <CheckSquare className="h-3 w-3" />
                        {m.action_items_completed}/{m.action_items_count} tasks
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    onClick={(e) => toggleStar(m, e)}
                    title={m.is_starred ? "Unstar" : "Star meeting"}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-amber-500 dark:hover:bg-slate-800"
                  >
                    <Star
                      className={`h-4 w-4 ${m.is_starred ? "fill-amber-400 text-amber-400" : ""}`}
                    />
                  </button>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setEditing(m);
                    }}
                    title="Edit metadata"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-[#635BFF] dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => handleDelete(m, e)}
                    title="Delete meeting"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Create & Edit Modals */}
      <CreateMeetingModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => router.push(`/meetings/${created.id}`)}
      />
      <EditMeetingModal
        open={Boolean(editing)}
        meeting={editing}
        onClose={() => setEditing(null)}
        onUpdated={() => loadData()}
      />
    </div>
  );
}
