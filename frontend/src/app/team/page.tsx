"use client";

import React from "react";
import { ShieldCheck, UserPlus, Users } from "lucide-react";
import { useToast } from "@/contexts/ToastContext";

const TEAM = [
  { name: "Vivek", role: "Workspace Admin", email: "vivek@company.com", color: "#635BFF" },
  { name: "Priya Nair", role: "Product Design", email: "priya.nair@company.com", color: "#EC4899" },
  { name: "Sarah Jenkins", role: "Staff Engineer", email: "sarah.jenkins@company.com", color: "#0EA5E9" },
  { name: "Marcus Chen", role: "Backend Lead", email: "marcus.chen@company.com", color: "#10B981" },
];

export default function TeamPage() {
  const { toast } = useToast();
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Team &amp; Collaboration
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Manage workspace seats, shared meeting channels, and role permissions.
          </p>
        </div>
        <button
          onClick={() => toast("Team invites & RBAC sharing are coming soon!", "info")}
          className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5249F5]"
        >
          <UserPlus className="h-4 w-4" />
          Invite Teammate
        </button>
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        <ShieldCheck className="h-5 w-5 shrink-0" />
        <span>
          <strong>Coming Soon:</strong> Multi-user authentication, channel-level RBAC, and live collaborative commenting are planned for the next release. You are currently signed in as the default workspace admin (<strong>Vivek</strong>).
        </span>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#141724]">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800">
          <Users className="h-4 w-4 text-[#635BFF]" />
          Workspace Members ({TEAM.length})
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {TEAM.map((m) => (
            <div key={m.email} className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div
                  style={{ backgroundColor: m.color }}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
                >
                  {m.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{m.name}</p>
                  <p className="text-xs text-slate-400">{m.email}</p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {m.role}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
