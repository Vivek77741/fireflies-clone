"use client";

import React from "react";
import {
  BarChart3,
  BookOpen,
  HelpCircle,
  Highlighter,
  Layers,
  Smile,
  Users,
} from "lucide-react";
import type { MeetingDetail } from "@/lib/types";
import { formatDuration, formatTimestamp, getInitials } from "@/lib/format";

interface LeftAnalyticsPanelProps {
  meeting: MeetingDetail;
  currentTime: number;
  selectedSpeaker: string | null;
  onSelectSpeaker: (speaker: string | null) => void;
  quickFilter: "all" | "questions" | "annotated";
  onChangeQuickFilter: (f: "all" | "questions" | "annotated") => void;
  onSeek: (time: number) => void;
}

export default function LeftAnalyticsPanel({
  meeting,
  currentTime,
  selectedSpeaker,
  onSelectSpeaker,
  quickFilter,
  onChangeQuickFilter,
  onSeek,
}: LeftAnalyticsPanelProps) {
  const totalTalk = meeting.participants.reduce((acc, p) => acc + p.talk_time_seconds, 0) || 1;
  const questionCount = meeting.segments.filter((s) => s.is_question).length;
  const annotatedIds = new Set(meeting.annotations.map((a) => a.segment_id));

  return (
    <aside className="flex h-full flex-col gap-5 overflow-y-auto border-r border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#121521]">
      {/* Smart Filters */}
      <div>
        <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <Layers className="h-3.5 w-3.5 text-[#635BFF]" />
          AI Smart Filters
        </h3>
        <div className="space-y-1">
          {[
            { id: "all", label: "All Transcript", count: meeting.segments.length, icon: BarChart3 },
            { id: "questions", label: "Questions", count: questionCount, icon: HelpCircle },
            { id: "annotated", label: "Highlights & Notes", count: annotatedIds.size, icon: Highlighter },
          ].map((item) => {
            const Icon = item.icon;
            const active = quickFilter === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeQuickFilter(item.id as "all" | "questions" | "annotated")}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-[#635BFF]/10 text-[#635BFF] dark:bg-[#635BFF]/20 dark:text-[#A5A0FF]"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sentiment Breakdown */}
      <div>
        <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <Smile className="h-3.5 w-3.5 text-emerald-500" />
          Sentiment
        </h3>
        <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              style={{ width: `${meeting.sentiment_positive}%` }}
              className="bg-emerald-500"
              title={`Positive ${meeting.sentiment_positive}%`}
            />
            <div
              style={{ width: `${meeting.sentiment_neutral}%` }}
              className="bg-slate-400"
              title={`Neutral ${meeting.sentiment_neutral}%`}
            />
            <div
              style={{ width: `${meeting.sentiment_negative}%` }}
              className="bg-rose-500"
              title={`Negative ${meeting.sentiment_negative}%`}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold">
            <span className="text-emerald-600 dark:text-emerald-400">
              Pos {meeting.sentiment_positive}%
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Neu {meeting.sentiment_neutral}%
            </span>
            <span className="text-rose-500">Neg {meeting.sentiment_negative}%</span>
          </div>
        </div>
      </div>

      {/* Speaker Talk-Time Analytics */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Users className="h-3.5 w-3.5 text-sky-500" />
            Speakers
          </h3>
          {selectedSpeaker && (
            <button
              onClick={() => onSelectSpeaker(null)}
              className="text-[11px] font-semibold text-[#635BFF] hover:underline"
            >
              Show all
            </button>
          )}
        </div>
        <div className="space-y-2">
          {meeting.participants.map((p) => {
            const pct = Math.round((p.talk_time_seconds / totalTalk) * 100);
            const active = selectedSpeaker === p.name;
            return (
              <button
                key={p.id}
                onClick={() => onSelectSpeaker(active ? null : p.name)}
                className={`w-full rounded-xl border p-2.5 text-left transition ${
                  active
                    ? "border-[#635BFF] bg-[#635BFF]/5 dark:bg-[#635BFF]/15"
                    : "border-slate-100 hover:border-slate-200 dark:border-slate-800 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      style={{ backgroundColor: p.avatar_color }}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    >
                      {getInitials(p.name)}
                    </span>
                    <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {p.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">{pct}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    style={{ width: `${pct}%`, backgroundColor: p.avatar_color }}
                    className="h-full rounded-full"
                  />
                </div>
                <p className="mt-1 text-[10px] text-slate-400">
                  {formatDuration(p.talk_time_seconds)} · {p.word_count} words
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chapters / Outline */}
      <div>
        <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <BookOpen className="h-3.5 w-3.5 text-amber-500" />
          Chapters &amp; Outline
        </h3>
        <div className="space-y-1.5">
          {meeting.chapters.map((ch) => {
            const isActive = currentTime >= ch.start_time && currentTime < ch.end_time;
            return (
              <button
                key={ch.id}
                onClick={() => onSeek(ch.start_time)}
                className={`w-full rounded-xl border p-2.5 text-left transition ${
                  isActive
                    ? "border-[#635BFF]/50 bg-[#635BFF]/8 dark:bg-[#635BFF]/15"
                    : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {ch.title}
                  </span>
                  <span className="shrink-0 rounded bg-[#635BFF]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#635BFF]">
                    {formatTimestamp(ch.start_time)}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {ch.summary}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
