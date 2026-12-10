"use client";

import React, { useState } from "react";
import { FileText, Upload, Sparkles, X, ClipboardPaste, FormInput } from "lucide-react";
import { api } from "@/lib/api";
import type { MeetingDetail } from "@/lib/types";
import { useToast } from "@/contexts/ToastContext";

interface CreateMeetingModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (meeting: MeetingDetail) => void;
}

const SAMPLE_TRANSCRIPT = `[00:00] Vivek: Thanks everyone for joining our Q1 Launch Readiness check-in.
[00:14] Priya Nair: The onboarding redesign is complete and tested across mobile and desktop.
[00:30] Marcus Chen: Backend API latency is steady at 95ms. I will finalize the deployment checklist by Friday.
[00:48] Vivek: Awesome! Should we schedule the customer beta invite for Monday morning?
[01:02] Priya Nair: Yes, let's send the beta announcement Monday at 9 AM.`;

export default function CreateMeetingModal({
  open,
  onClose,
  onCreated,
}: CreateMeetingModalProps) {
  const { toast } = useToast();
  const [mode, setMode] = useState<"paste" | "upload" | "form">("paste");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [platform, setPlatform] = useState("zoom");
  const [participants, setParticipants] = useState("Vivek, Priya Nair, Marcus Chen");
  const [tags, setTags] = useState("Product, Sync");
  const [rawTranscript, setRawTranscript] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast("Please enter a meeting title", "error");
      return;
    }
    setSubmitting(true);
    try {
      let created: MeetingDetail;
      if (mode === "upload") {
        if (!file) {
          toast("Please select a .txt, .vtt, or .json transcript file", "error");
          setSubmitting(false);
          return;
        }
        const fd = new FormData();
        fd.append("file", file);
        fd.append("title", title.trim());
        fd.append("description", description.trim());
        fd.append("platform", platform);
        fd.append("participants", participants);
        fd.append("tags", tags);
        created = await api.uploadMeeting(fd);
      } else {
        created = await api.createMeeting({
          title: title.trim(),
          description: description.trim(),
          platform,
          participants: participants
            .split(",")
            .map((p) => p.trim())
            .filter(Boolean),
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          raw_transcript: mode === "paste" ? rawTranscript : undefined,
        });
      }
      toast("Meeting created with AI summary & action items!");
      onCreated(created);
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to create meeting", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#151824]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#635BFF]/10 text-[#635BFF]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                New Meeting &amp; AI Notes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Paste a transcript, upload .vtt/.txt/.json, or create from a form.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          {[
            { id: "paste", label: "Paste Transcript", icon: ClipboardPaste },
            { id: "upload", label: "Upload File", icon: Upload },
            { id: "form", label: "Quick Form", icon: FormInput },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id as "paste" | "upload" | "form")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-white text-[#635BFF] shadow-sm dark:bg-[#1E2233] dark:text-[#A5A0FF]"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Meeting Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Q1 Launch Readiness Sync"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="zoom">Zoom</option>
                <option value="google_meet">Google Meet</option>
                <option value="teams">Microsoft Teams</option>
                <option value="upload">Uploaded File</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Participants (comma-separated)
              </label>
              <input
                value={participants}
                onChange={(e) => setParticipants(e.target.value)}
                placeholder="Vivek, Priya Nair"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Tags / Topics (comma-separated)
              </label>
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="Product, Roadmap, AI"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {mode === "paste" && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Transcript Text (supports `[MM:SS] Speaker: text`, VTT, or JSON)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (!title) setTitle("Q1 Launch Readiness Check-in");
                    setRawTranscript(SAMPLE_TRANSCRIPT);
                  }}
                  className="text-xs font-semibold text-[#635BFF] hover:underline"
                >
                  Insert Sample
                </button>
              </div>
              <textarea
                rows={7}
                value={rawTranscript}
                onChange={(e) => setRawTranscript(e.target.value)}
                placeholder="[00:00] Vivek: Let's review our launch checklist..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          )}

          {mode === "upload" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Transcript File (.vtt, .txt, .json)
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center transition hover:border-[#635BFF] dark:border-slate-700 dark:bg-slate-900/50">
                <FileText className="h-8 w-8 text-[#635BFF]" />
                <span className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {file ? file.name : "Click to choose a transcript file"}
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  Supports WebVTT (.vtt), Plain Text (.txt), or JSON (.json)
                </span>
                <input
                  type="file"
                  accept=".txt,.vtt,.json"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          )}

          {mode === "form" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Meeting Notes / Agenda Summary
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Key context, agenda items, or kickoff notes..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-[#635BFF] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5249F5] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {submitting ? "Generating AI Notes..." : "Create & Summarize"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
