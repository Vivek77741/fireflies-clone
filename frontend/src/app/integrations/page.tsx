"use client";

import React from "react";
import { Blocks, Calendar, MessageSquare, Video, Briefcase, FileText } from "lucide-react";
import { useToast } from "@/contexts/ToastContext";

const INTEGRATIONS = [
  { name: "Zoom", category: "Video Conferencing", desc: "Auto-join Zoom meetings with Fred bot and sync cloud recordings.", icon: Video, color: "bg-blue-500" },
  { name: "Google Meet", category: "Video Conferencing", desc: "Automatically capture and transcribe Google Meet calls from your calendar.", icon: Video, color: "bg-emerald-500" },
  { name: "Microsoft Teams", category: "Video Conferencing", desc: "Record Teams meetings and post AI summaries directly to team channels.", icon: Video, color: "bg-indigo-500" },
  { name: "Google Calendar", category: "Calendar", desc: "Sync upcoming events so Fireflies knows which calls to join automatically.", icon: Calendar, color: "bg-sky-500" },
  { name: "Slack", category: "Collaboration", desc: "Send AI Super Summaries and action items to #product or #sales channels.", icon: MessageSquare, color: "bg-pink-500" },
  { name: "Salesforce", category: "CRM", desc: "Log discovery call notes, objections, and next steps directly to opportunities.", icon: Briefcase, color: "bg-cyan-600" },
  { name: "HubSpot", category: "CRM", desc: "Auto-enrich deal timelines with transcripts and buyer sentiment.", icon: Briefcase, color: "bg-orange-500" },
  { name: "Notion", category: "Knowledge Base", desc: "Export structured meeting docs and action items into Notion databases.", icon: FileText, color: "bg-slate-800" },
];

export default function IntegrationsPage() {
  const { toast } = useToast();
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Integrations
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Connect your video conferencing, calendar, CRM, and workspace tools.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
          <Blocks className="h-3.5 w-3.5" />
          Coming Soon
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {INTEGRATIONS.map((app) => {
          const Icon = app.icon;
          return (
            <div
              key={app.name}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141724]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${app.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {app.category}
                  </span>
                </div>
                <h3 className="mt-3.5 text-base font-bold text-slate-900 dark:text-white">
                  {app.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {app.desc}
                </p>
              </div>
              <button
                onClick={() => toast(`${app.name} integration is coming soon!`, "info")}
                className="mt-4 w-full rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#635BFF] hover:text-[#635BFF] dark:border-slate-700 dark:text-slate-200"
              >
                Connect (Coming Soon)
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
