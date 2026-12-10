"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FileAudio2, FileText, Sparkles, Upload } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/contexts/ToastContext";

export default function UploadsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [participants, setParticipants] = useState("Vivek, Jordan Blake");
  const [tags, setTags] = useState("Upload, Review");
  const [file, setFile] = useState<File | null>(null);
  const [pasted, setPasted] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast("Please enter a meeting title", "error");
      return;
    }
    setSubmitting(true);
    try {
      let created;
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("title", title.trim());
        fd.append("platform", "upload");
        fd.append("participants", participants);
        fd.append("tags", tags);
        created = await api.uploadMeeting(fd);
      } else {
        created = await api.createMeeting({
          title: title.trim(),
          platform: "upload",
          participants: participants
            .split(",")
            .map((p) => p.trim())
            .filter(Boolean),
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          raw_transcript: pasted,
        });
      }
      toast("Transcript processed & AI summary generated!");
      router.push(`/meetings/${created.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        Upload &amp; Transcribe
      </h1>
      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
        Import a `.vtt`, `.txt`, or `.json` transcript file (or paste text) to automatically extract AI summaries, chapters, and action items.
      </p>

      {/* Live Speech-to-Text Placeholder Banner */}
      <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#635BFF] text-white">
            <FileAudio2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Direct Audio/Video Speech-to-Text (.mp3, .mp4, .wav)
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Live speech-to-text transcription is coming soon. Upload `.vtt`, `.txt`, or `.json` transcripts below right now.
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
          Coming Soon
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#141724]"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Meeting Title *
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Customer Onboarding Walkthrough"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Participants
            </label>
            <input
              value={participants}
              onChange={(e) => setParticipants(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tags
            </label>
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center transition hover:border-[#635BFF] dark:border-slate-700 dark:bg-slate-900/50">
          <Upload className="h-8 w-8 text-[#635BFF]" />
          <span className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            {file ? file.name : "Drop or select a .vtt, .txt, or .json transcript file"}
          </span>
          <span className="mt-1 text-xs text-slate-400">
            Or leave empty and paste transcript lines below
          </span>
          <input
            type="file"
            accept=".txt,.vtt,.json"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>

        {!file && (
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <FileText className="h-3.5 w-3.5 text-[#635BFF]" />
              Or Paste Transcript Text
            </label>
            <textarea
              rows={6}
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder="[00:00] Vivek: Let's review the onboarding metrics..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5249F5] disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {submitting ? "Processing..." : "Process & Generate AI Notes"}
          </button>
        </div>
      </form>
    </div>
  );
}
