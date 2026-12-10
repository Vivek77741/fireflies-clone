"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  FileText,
  Pencil,
  Printer,
  Share2,
  Star,
  Trash2,
  Video,
} from "lucide-react";
import { api } from "@/lib/api";
import type { MeetingDetail } from "@/lib/types";
import { formatDuration, formatMeetingDateTime, platformLabel } from "@/lib/format";
import { useToast } from "@/contexts/ToastContext";
import LeftAnalyticsPanel from "@/components/detail/LeftAnalyticsPanel";
import SummaryNotesPanel from "@/components/detail/SummaryNotesPanel";
import TranscriptPanel from "@/components/detail/TranscriptPanel";
import MediaPlayerBar from "@/components/detail/MediaPlayerBar";
import EditMeetingModal from "@/components/meetings/EditMeetingModal";

function MeetingDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const meetingId = String(params.id);
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Player state (bi-directionally synced with transcript & chapters)
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [muted, setMuted] = useState(false);

  // Filters
  const [selectedSpeaker, setSelectedSpeaker] = useState<string | null>(null);
  const [quickFilter, setQuickFilter] = useState<"all" | "questions" | "annotated">("all");

  // Menus & Modals
  const [exportOpen, setExportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const loadMeeting = useCallback(async () => {
    try {
      const data = await api.getMeeting(meetingId);
      setMeeting(data);
    } catch {
      toast("Meeting not found", "error");
      router.push("/");
    } finally {
      setLoading(false);
    }
  }, [meetingId, router, toast]);

  useEffect(() => {
    loadMeeting();
  }, [loadMeeting]);

  // Honor ?t=seconds deep link from Global Search / Soundbites
  useEffect(() => {
    const tParam = searchParams.get("t");
    if (tParam && !Number.isNaN(Number(tParam))) {
      setCurrentTime(Math.max(0, Number(tParam)));
    }
  }, [searchParams]);

  // Smooth playback timer
  useEffect(() => {
    if (!isPlaying || !meeting) return;
    const duration = Math.max(meeting.duration_seconds, 1);
    const interval = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * playbackRate;
        if (next >= duration) {
          setIsPlaying(false);
          return duration;
        }
        return next;
      });
    }, 250);
    return () => clearInterval(interval);
  }, [isPlaying, playbackRate, meeting]);

  // Active transcript segment for voice synthesis
  const activeSegment = useMemo(() => {
    if (!meeting) return null;
    return (
      meeting.segments.find(
        (s) => currentTime >= s.start_time && currentTime < s.end_time
      ) || null
    );
  }, [meeting, currentTime]);

  const lastSpokenKeyRef = useRef<string>("");

  // Browser Web Speech API — speaks each transcript segment aloud with distinct voices per speaker
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;

    if (!isPlaying || muted || !activeSegment || !meeting) {
      synth.cancel();
      lastSpokenKeyRef.current = "";
      return;
    }

    const speakKey = `${activeSegment.id}@${playbackRate}`;
    if (lastSpokenKeyRef.current === speakKey) return;
    lastSpokenKeyRef.current = speakKey;

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(activeSegment.text);
    utterance.rate = Math.min(2, Math.max(0.5, playbackRate));

    // Assign a consistent voice & subtle pitch per speaker
    const voices = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
    const speakerIndex = Math.max(
      0,
      meeting.participants.findIndex((p) => p.name === activeSegment.speaker_name)
    );
    if (voices.length > 0) {
      utterance.voice = voices[speakerIndex % voices.length];
    }
    const pitches = [1.0, 1.12, 0.9, 1.06, 0.95, 1.16];
    utterance.pitch = pitches[speakerIndex % pitches.length];

    synth.speak(utterance);
  }, [isPlaying, muted, activeSegment, playbackRate, meeting]);

  // Stop speech when leaving the meeting page
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSeek = (time: number) => {
    lastSpokenKeyRef.current = "";
    setCurrentTime(Math.max(0, time));
  };

  const toggleStar = async () => {
    if (!meeting) return;
    try {
      const updated = await api.updateMeeting(meeting.id, { is_starred: !meeting.is_starred });
      setMeeting(updated);
      toast(updated.is_starred ? "Meeting starred" : "Removed star");
    } catch {
      toast("Could not update star", "error");
    }
  };

  const handleDelete = async () => {
    if (!meeting) return;
    if (!window.confirm(`Delete "${meeting.title}" permanently?`)) return;
    try {
      await api.deleteMeeting(meeting.id);
      toast("Meeting deleted");
      router.push("/");
    } catch {
      toast("Failed to delete meeting", "error");
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast("Meeting link copied to clipboard! Team sharing permissions coming soon.", "info");
  };

  if (loading || !meeting) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-sm font-medium text-slate-400">Loading meeting workspace...</div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Meeting Sub-Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#121521] sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="no-print flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {meeting.title}
              </h1>
              <button
                onClick={toggleStar}
                className="no-print shrink-0 text-slate-400 hover:text-amber-500"
              >
                <Star
                  className={`h-4 w-4 ${
                    meeting.is_starred ? "fill-amber-400 text-amber-400" : ""
                  }`}
                />
              </button>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <Video className="h-3.5 w-3.5 text-[#635BFF]" />
                {platformLabel(meeting.platform)}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatMeetingDateTime(meeting.meeting_date)}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(meeting.duration_seconds)}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="no-print flex items-center gap-2">
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              onClick={() => setExportOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
            {exportOpen && (
              <div
                className="absolute right-0 z-40 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-[#171A27]"
                onMouseLeave={() => setExportOpen(false)}
              >
                <a
                  href={api.exportUrl(meeting.id, "md")}
                  download
                  onClick={() => {
                    setExportOpen(false);
                    toast("Downloading Markdown summary & transcript");
                  }}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FileText className="h-3.5 w-3.5 text-[#635BFF]" />
                  Export Markdown (.md)
                </a>
                <a
                  href={api.exportUrl(meeting.id, "txt")}
                  download
                  onClick={() => {
                    setExportOpen(false);
                    toast("Downloading Plain Text transcript");
                  }}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FileText className="h-3.5 w-3.5 text-sky-500" />
                  Export Plain Text (.txt)
                </a>
                <button
                  onClick={() => {
                    setExportOpen(false);
                    window.print();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Printer className="h-3.5 w-3.5 text-emerald-500" />
                  Print / Save PDF
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>

          <button
            onClick={handleDelete}
            title="Delete meeting"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Signature Fireflies 3-Pane Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[260px_minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="hidden min-h-0 lg:block">
          <LeftAnalyticsPanel
            meeting={meeting}
            currentTime={currentTime}
            selectedSpeaker={selectedSpeaker}
            onSelectSpeaker={setSelectedSpeaker}
            quickFilter={quickFilter}
            onChangeQuickFilter={setQuickFilter}
            onSeek={handleSeek}
          />
        </div>

        <div className="min-h-0">
          <SummaryNotesPanel
            meeting={meeting}
            onRefresh={loadMeeting}
            onSeek={handleSeek}
          />
        </div>

        <div className="min-h-0">
          <TranscriptPanel
            meeting={meeting}
            currentTime={currentTime}
            selectedSpeaker={selectedSpeaker}
            quickFilter={quickFilter}
            onSeek={handleSeek}
            onRefresh={loadMeeting}
          />
        </div>
      </div>

      {/* Bottom Sticky Media Player */}
      <MediaPlayerBar
        duration={meeting.duration_seconds}
        currentTime={currentTime}
        isPlaying={isPlaying}
        playbackRate={playbackRate}
        muted={muted}
        chapters={meeting.chapters}
        segments={meeting.segments}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onSeek={handleSeek}
        onChangeRate={setPlaybackRate}
        onToggleMute={() => setMuted((m) => !m)}
      />

      <EditMeetingModal
        open={editOpen}
        meeting={meeting}
        onClose={() => setEditOpen(false)}
        onUpdated={(updated) => setMeeting(updated)}
      />
    </div>
  );
}

export default function MeetingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center text-sm text-slate-400">
          Loading meeting workspace...
        </div>
      }
    >
      <MeetingDetailContent />
    </Suspense>
  );
}
