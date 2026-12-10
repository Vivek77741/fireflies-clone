"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock, Highlighter, MessageSquare, Scissors, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Annotation } from "@/lib/types";
import { formatTimestamp } from "@/lib/format";
import { useToast } from "@/contexts/ToastContext";

export default function SoundbitesPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Annotation[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  const load = async (kind?: string) => {
    setLoading(true);
    try {
      const res = await api.listAnnotations(kind && kind !== "all" ? kind : undefined);
      setItems(res);
    } catch {
      toast("Failed to load soundbites", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
  }, [filter]);

  const handleDelete = async (id: string) => {
    try {
      await api.deleteAnnotation(id);
      setItems((prev) => prev.filter((a) => a.id !== id));
      toast("Removed clip");
    } catch {
      toast("Failed to remove clip", "error");
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Soundbites &amp; Highlights
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Key moments, highlights, and comments clipped from your meeting transcripts.
          </p>
        </div>
        <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          {[
            { id: "all", label: "All" },
            { id: "soundbite", label: "Soundbites" },
            { id: "highlight", label: "Highlights" },
            { id: "comment", label: "Comments" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? "bg-white text-[#635BFF] shadow-xs dark:bg-[#1E2233] dark:text-[#A5A0FF]"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#141724]"
            />
          ))
        ) : items.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center dark:border-slate-700 dark:bg-[#141724]">
            <Scissors className="mx-auto h-8 w-8 text-[#635BFF]" />
            <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-white">
              No clips in this view yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Open any meeting and hover over a transcript segment to create a Soundbite or Highlight.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141724]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      item.kind === "soundbite"
                        ? "bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300"
                        : item.kind === "highlight"
                        ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                        : "bg-indigo-50 text-[#635BFF] dark:bg-indigo-950/60 dark:text-indigo-300"
                    }`}
                  >
                    {item.kind === "soundbite" ? (
                      <Scissors className="h-3 w-3" />
                    ) : item.kind === "highlight" ? (
                      <Highlighter className="h-3 w-3" />
                    ) : (
                      <MessageSquare className="h-3 w-3" />
                    )}
                    {item.kind}
                  </span>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {item.title && (
                  <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                )}
                {item.content && (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{item.content}</p>
                )}
                {item.segment_text && (
                  <blockquote className="mt-3 rounded-xl bg-slate-50 p-3 text-xs italic text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                    &ldquo;{item.segment_text}&rdquo;
                    <span className="mt-1 block not-italic font-semibold text-slate-500">
                      — {item.speaker_name}
                    </span>
                  </blockquote>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <span className="truncate font-medium text-slate-500">
                  {item.meeting_title || "Meeting"}
                </span>
                <Link
                  href={`/meetings/${item.meeting_id}${
                    item.start_time != null ? `?t=${Math.floor(item.start_time)}` : ""
                  }`}
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#635BFF] hover:underline"
                >
                  <Clock className="h-3 w-3" />
                  {formatTimestamp(item.start_time)}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
