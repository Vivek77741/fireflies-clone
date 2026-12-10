"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Highlighter,
  MessageSquare,
  Scissors,
  Search,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import type { MeetingDetail, TranscriptSegment } from "@/lib/types";
import { formatTimestamp, getInitials } from "@/lib/format";
import { useToast } from "@/contexts/ToastContext";

interface TranscriptPanelProps {
  meeting: MeetingDetail;
  currentTime: number;
  selectedSpeaker: string | null;
  quickFilter: "all" | "questions" | "annotated";
  onSeek: (time: number) => void;
  onRefresh: () => Promise<void>;
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const regex = new RegExp(`(${escapeRegex(query.trim())})`, "gi");
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === query.trim().toLowerCase() ? (
          <mark
            key={i}
            className="rounded bg-amber-200 px-0.5 text-slate-900 dark:bg-amber-400/40 dark:text-white"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

export default function TranscriptPanel({
  meeting,
  currentTime,
  selectedSpeaker,
  quickFilter,
  onSeek,
  onRefresh,
}: TranscriptPanelProps) {
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [matchCursor, setMatchCursor] = useState(0);
  const [autoScroll, setAutoScroll] = useState(true);

  // Quick annotation composer
  const [annotatingSeg, setAnnotatingSeg] = useState<{
    segment: TranscriptSegment;
    kind: "comment" | "soundbite";
  } | null>(null);
  const [annTitle, setAnnTitle] = useState("");
  const [annContent, setAnnContent] = useState("");

  const segmentRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const speakerColors = useMemo(() => {
    const map: Record<string, string> = {};
    meeting.participants.forEach((p) => {
      map[p.name] = p.avatar_color;
    });
    return map;
  }, [meeting.participants]);

  const annotationsBySeg = useMemo(() => {
    const map: Record<string, typeof meeting.annotations> = {};
    meeting.annotations.forEach((a) => {
      if (!map[a.segment_id]) map[a.segment_id] = [];
      map[a.segment_id].push(a);
    });
    return map;
  }, [meeting.annotations]);

  const filteredSegments = useMemo(() => {
    return meeting.segments.filter((seg) => {
      if (selectedSpeaker && seg.speaker_name !== selectedSpeaker) return false;
      if (quickFilter === "questions" && !seg.is_question) return false;
      if (quickFilter === "annotated" && !annotationsBySeg[seg.id]?.length) return false;
      return true;
    });
  }, [meeting.segments, selectedSpeaker, quickFilter, annotationsBySeg]);

  const matchingSegmentIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return filteredSegments
      .filter((s) => s.text.toLowerCase().includes(q) || s.speaker_name.toLowerCase().includes(q))
      .map((s) => s.id);
  }, [filteredSegments, query]);

  // Reset cursor when search changes
  useEffect(() => {
    setMatchCursor(0);
  }, [query]);

  // Active segment based on player currentTime
  const activeSegmentId = useMemo(() => {
    const active = meeting.segments.find(
      (s) => currentTime >= s.start_time && currentTime < s.end_time
    );
    return active?.id || null;
  }, [meeting.segments, currentTime]);

  // Auto-scroll active segment into view during playback
  useEffect(() => {
    if (!autoScroll || !activeSegmentId || query.trim()) return;
    const el = segmentRefs.current[activeSegmentId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeSegmentId, autoScroll, query]);

  const jumpToMatch = (nextIdx: number) => {
    if (!matchingSegmentIds.length) return;
    const wrapped = (nextIdx + matchingSegmentIds.length) % matchingSegmentIds.length;
    setMatchCursor(wrapped);
    const id = matchingSegmentIds[wrapped];
    const el = segmentRefs.current[id];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    const seg = meeting.segments.find((s) => s.id === id);
    if (seg) onSeek(seg.start_time);
  };

  const quickHighlight = async (seg: TranscriptSegment) => {
    try {
      await api.createAnnotation(meeting.id, {
        segment_id: seg.id,
        kind: "highlight",
        title: `Highlight (${seg.speaker_name})`,
        content: seg.text.slice(0, 120),
      });
      toast("Segment highlighted");
      await onRefresh();
    } catch {
      toast("Failed to highlight", "error");
    }
  };

  const submitAnnotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annotatingSeg) return;
    try {
      await api.createAnnotation(meeting.id, {
        segment_id: annotatingSeg.segment.id,
        kind: annotatingSeg.kind,
        title: annTitle.trim() || (annotatingSeg.kind === "soundbite" ? "Key Soundbite" : ""),
        content: annContent.trim(),
      });
      toast(annotatingSeg.kind === "soundbite" ? "Soundbite saved!" : "Comment added!");
      setAnnotatingSeg(null);
      setAnnTitle("");
      setAnnContent("");
      await onRefresh();
    } catch {
      toast("Failed to save annotation", "error");
    }
  };

  return (
    <section className="flex h-full flex-col overflow-hidden bg-white dark:bg-[#121521]">
      {/* Sticky Transcript Header & Search */}
      <div className="no-print shrink-0 border-b border-slate-200/80 p-3.5 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Interactive Transcript ({filteredSegments.length})
          </h3>
          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
              className="rounded border-slate-300 accent-[#635BFF]"
            />
            Auto-scroll
          </label>
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 focus-within:border-[#635BFF] focus-within:bg-white dark:border-slate-700 dark:bg-slate-900">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search within transcript..."
            className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          {query && (
            <>
              <span className="shrink-0 text-[11px] font-semibold text-slate-400">
                {matchingSegmentIds.length > 0
                  ? `${matchCursor + 1}/${matchingSegmentIds.length}`
                  : "0"}
              </span>
              <button
                onClick={() => jumpToMatch(matchCursor - 1)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => jumpToMatch(matchCursor + 1)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setQuery("")}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Transcript Lines */}
      <div className="flex-1 space-y-1.5 overflow-y-auto p-3.5">
        {filteredSegments.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No transcript segments match the active filter.
          </div>
        ) : (
          filteredSegments.map((seg) => {
            const isActive = seg.id === activeSegmentId;
            const segAnns = annotationsBySeg[seg.id] || [];
            const isHighlighted = segAnns.some((a) => a.kind === "highlight" || a.kind === "soundbite");
            const color = speakerColors[seg.speaker_name] || "#635BFF";

            return (
              <div
                key={seg.id}
                ref={(el) => {
                  segmentRefs.current[seg.id] = el;
                }}
                onClick={() => onSeek(seg.start_time)}
                className={`group relative cursor-pointer rounded-xl border-l-3 p-3 transition ${
                  isActive
                    ? "border-l-[#635BFF] bg-[#635BFF]/8 dark:bg-[#635BFF]/18"
                    : isHighlighted
                    ? "border-l-amber-400 bg-amber-50/50 hover:bg-amber-50 dark:bg-amber-950/20"
                    : "border-l-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      style={{ backgroundColor: color }}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    >
                      {getInitials(seg.speaker_name)}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {seg.speaker_name}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      {formatTimestamp(seg.start_time)}
                    </span>
                    {seg.is_question && (
                      <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
                        Q
                      </span>
                    )}
                  </div>

                  {/* Hover Action Toolbar */}
                  <div
                    className="no-print flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      title="Highlight line"
                      onClick={() => quickHighlight(seg)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-amber-100 hover:text-amber-700 dark:hover:bg-amber-900/40"
                    >
                      <Highlighter className="h-3.5 w-3.5" />
                    </button>
                    <button
                      title="Create Soundbite"
                      onClick={() => {
                        setAnnotatingSeg({ segment: seg, kind: "soundbite" });
                        setAnnTitle(`${seg.speaker_name} clip`);
                        setAnnContent("");
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-pink-100 hover:text-pink-600 dark:hover:bg-pink-900/40"
                    >
                      <Scissors className="h-3.5 w-3.5" />
                    </button>
                    <button
                      title="Add comment"
                      onClick={() => {
                        setAnnotatingSeg({ segment: seg, kind: "comment" });
                        setAnnTitle("");
                        setAnnContent("");
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-indigo-100 hover:text-[#635BFF] dark:hover:bg-indigo-900/40"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                    </button>
                    <button
                      title="Copy text"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `[${formatTimestamp(seg.start_time)}] ${seg.speaker_name}: ${seg.text}`
                        );
                        toast("Transcript line copied");
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-1.5 pl-8 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  <HighlightedText text={seg.text} query={query} />
                </p>

                {/* Inline Annotation Badges */}
                {segAnns.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 pl-8">
                    {segAnns.map((a) => (
                      <span
                        key={a.id}
                        className="inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-medium text-slate-600 shadow-2xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                      >
                        {a.kind === "soundbite" ? "✂️" : a.kind === "highlight" ? "✨" : "💬"}{" "}
                        {a.title || a.content.slice(0, 40)}
                      </span>
                    ))}
                  </div>
                )}

                {/* Inline Composer */}
                {annotatingSeg?.segment.id === seg.id && (
                  <form
                    onSubmit={submitAnnotation}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-2.5 ml-8 space-y-2 rounded-xl border border-[#635BFF]/30 bg-white p-3 shadow-sm dark:bg-[#171A27]"
                  >
                    <p className="text-[11px] font-bold text-[#635BFF]">
                      {annotatingSeg.kind === "soundbite"
                        ? "Create Soundbite Clip"
                        : "Add Comment on Segment"}
                    </p>
                    {annotatingSeg.kind === "soundbite" && (
                      <input
                        value={annTitle}
                        onChange={(e) => setAnnTitle(e.target.value)}
                        placeholder="Soundbite title..."
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    )}
                    <input
                      autoFocus
                      value={annContent}
                      onChange={(e) => setAnnContent(e.target.value)}
                      placeholder={
                        annotatingSeg.kind === "soundbite"
                          ? "Why is this clip important?"
                          : "Write a note or @mention..."
                      }
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAnnotatingSeg(null)}
                        className="rounded-lg px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg bg-[#635BFF] px-3 py-1 text-xs font-semibold text-white hover:bg-[#5249F5]"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
