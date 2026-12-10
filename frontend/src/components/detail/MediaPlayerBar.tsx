"use client";

import React, { useMemo } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Chapter, TranscriptSegment } from "@/lib/types";
import { formatTimestamp } from "@/lib/format";

interface MediaPlayerBarProps {
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  playbackRate: number;
  muted: boolean;
  chapters: Chapter[];
  segments: TranscriptSegment[];
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onChangeRate: (rate: number) => void;
  onToggleMute: () => void;
}

const RATES = [0.75, 1, 1.25, 1.5, 2];

export default function MediaPlayerBar({
  duration,
  currentTime,
  isPlaying,
  playbackRate,
  muted,
  chapters,
  segments,
  onTogglePlay,
  onSeek,
  onChangeRate,
  onToggleMute,
}: MediaPlayerBarProps) {
  const safeDuration = Math.max(duration, 1);
  const progressPct = Math.min(100, (currentTime / safeDuration) * 100);

  const activeSpeaker = useMemo(() => {
    const seg = segments.find((s) => currentTime >= s.start_time && currentTime < s.end_time);
    return seg?.speaker_name || segments[0]?.speaker_name || "Meeting Audio";
  }, [segments, currentTime]);

  const cycleRate = () => {
    const idx = RATES.indexOf(playbackRate);
    onChangeRate(RATES[(idx + 1) % RATES.length]);
  };

  return (
    <div className="no-print shrink-0 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-md dark:border-slate-800 dark:bg-[#121521]/95 sm:px-6">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onSeek(Math.max(0, currentTime - 10))}
            title="Rewind 10s"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            onClick={onTogglePlay}
            title={isPlaying ? "Pause" : "Play"}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#635BFF] text-white shadow-md shadow-[#635BFF]/30 transition hover:bg-[#5249F5] active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-4.5 w-4.5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
            )}
          </button>

          <button
            onClick={() => onSeek(Math.min(safeDuration, currentTime + 10))}
            title="Forward 10s"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <RotateCw className="h-4 w-4" />
          </button>

          <button
            onClick={cycleRate}
            title="Playback speed"
            className="ml-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600 transition hover:border-[#635BFF] hover:text-[#635BFF] dark:border-slate-700 dark:text-slate-300"
          >
            {playbackRate}x
          </button>
        </div>

        {/* Seek Bar + Chapter Ticks */}
        <div className="flex flex-1 flex-col gap-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  isPlaying && !muted ? "animate-pulse bg-emerald-500" : "bg-[#635BFF]"
                }`}
              />
              {activeSpeaker}
              {isPlaying && !muted && (
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Speaking
                </span>
              )}
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400">
              {formatTimestamp(currentTime)} / {formatTimestamp(safeDuration)}
            </span>
          </div>

          <div className="relative flex h-5 items-center">
            {/* Background track */}
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] transition-all duration-75"
              />
            </div>

            {/* Chapter Markers */}
            {chapters.map((ch) => {
              const left = Math.min(99, (ch.start_time / safeDuration) * 100);
              return (
                <span
                  key={ch.id}
                  style={{ left: `${left}%` }}
                  title={`Chapter: ${ch.title} (${formatTimestamp(ch.start_time)})`}
                  className="pointer-events-none absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-white/90 dark:bg-slate-950"
                />
              );
            })}

            {/* Native accessible range input overlay */}
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.5}
              value={Math.min(currentTime, safeDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek meeting playback"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
        </div>

        {/* Volume Toggle */}
        <button
          onClick={onToggleMute}
          title={muted ? "Unmute subtle audio cue" : "Mute audio"}
          className="hidden h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 sm:flex"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
