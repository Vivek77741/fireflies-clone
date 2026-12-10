"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Blocks,
  FileAudio2,
  Home,
  Moon,
  Plus,
  Radio,
  Scissors,
  Search,
  Settings,
  Sparkles,
  Sun,
  Upload,
  Users,
  Video,
  X,
  Clock,
  ArrowRight,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/api";
import type { SearchHit } from "@/lib/types";
import { formatMeetingDate, formatTimestamp, platformLabel } from "@/lib/format";

const NAV_ITEMS = [
  { href: "/", label: "Meetings", icon: Home },
  { href: "/uploads", label: "Uploads", icon: Upload },
  { href: "/soundbites", label: "Soundbites", icon: Scissors },
  { href: "/integrations", label: "Integrations", icon: Blocks, badge: "Soon" },
  { href: "/team", label: "Team", icon: Users, badge: "Soon" },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { dark, toggleTheme } = useTheme();
  const { toast } = useToast();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  const [liveBotOpen, setLiveBotOpen] = useState(false);
  const [liveUrl, setLiveUrl] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);

  // Ctrl+K / Cmd+K shortcut for Global Search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setLiveBotOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.globalSearch(trimmed);
        setSearchHits(res);
      } catch {
        setSearchHits([]);
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  const handleJoinLive = (e: React.FormEvent) => {
    e.preventDefault();
    toast("Fred Live Bot is coming soon! Upload or paste a transcript to test AI notes right now.", "info");
    setLiveUrl("");
    setLiveBotOpen(false);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F7F8FC] dark:bg-[#0D0F18]">
      {/* Left Navigation Sidebar (Fireflies Style) */}
      <aside className="no-print hidden w-60 shrink-0 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#121521] md:flex">
        {/* Brand */}
        <Link
          href="/"
          className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5 dark:border-slate-800/80"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#635BFF] via-[#7C3AED] to-[#EC4899] text-white shadow-md shadow-[#635BFF]/25">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white">
              fireflies<span className="text-[#635BFF]">.ai</span>
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              AI Notetaker
            </span>
          </div>
        </Link>

        {/* Quick Capture CTA */}
        <div className="p-3.5">
          <button
            onClick={() => setLiveBotOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#635BFF]/30 transition hover:bg-[#5249F5] active:scale-[0.99]"
          >
            <Radio className="h-4 w-4" />
            Add to Live Meeting
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/meetings")
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#635BFF]/10 text-[#635BFF] dark:bg-[#635BFF]/20 dark:text-[#A5A0FF]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${
                      active
                        ? "text-[#635BFF] dark:text-[#A5A0FF]"
                        : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                    }`}
                  />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Workspace Card & Logged-in User */}
        <div className="border-t border-slate-100 p-3.5 dark:border-slate-800/80">
          <div className="mb-3 rounded-xl bg-gradient-to-br from-[#635BFF]/10 via-violet-500/5 to-transparent p-3 dark:from-[#635BFF]/20">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <FileAudio2 className="h-3.5 w-3.5 text-[#635BFF]" />
                Pro Workspace
              </span>
              <span className="text-[#635BFF]">Active</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Unlimited transcripts, AskFred AI &amp; soundbites enabled.
            </p>
          </div>

          <Link
            href="/settings"
            className="flex items-center gap-2.5 rounded-xl p-1.5 transition hover:bg-slate-100 dark:hover:bg-slate-800/60"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#635BFF] text-xs font-bold text-white">
              VK
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                Vivek
              </p>
              <p className="truncate text-[11px] text-slate-400">
                vivek@company.com
              </p>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Navbar */}
        <header className="no-print flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#121521]/90 sm:px-6">
          {/* Global Search Trigger */}
          <button
            onClick={() => setSearchOpen(true)}
            className="flex w-full max-w-md items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm text-slate-500 transition hover:border-[#635BFF]/50 hover:bg-white dark:border-slate-700/80 dark:bg-slate-900/60 dark:text-slate-400 dark:hover:border-[#635BFF]/60"
          >
            <span className="flex items-center gap-2.5 truncate">
              <Search className="h-4 w-4 text-slate-400" />
              <span className="truncate">Search meetings, transcripts, speakers...</span>
            </span>
            <kbd className="hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-400 dark:border-slate-700 dark:bg-slate-800 sm:inline-block">
              Ctrl K
            </kbd>
          </button>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2">
            <Link
              href="/uploads"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#635BFF]/50 hover:text-[#635BFF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:inline-flex"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload
            </Link>

            <button
              onClick={toggleTheme}
              title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                title="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#635BFF]" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-[#171A27] z-50">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Notifications
                    </span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#635BFF] hover:underline"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        AI Summary Ready
                      </p>
                      <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                        &ldquo;Q4 Product Roadmap &amp; AI Features Sync&rdquo; has 4 extracted action items.
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        New Soundbite Created
                      </p>
                      <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                        David Park clipped &ldquo;4 hrs/week CRM Pain Point&rdquo; in Acme Corp Discovery.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/settings"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#635BFF] text-xs font-bold text-white shadow-sm md:hidden"
            >
              VK
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 p-4 pt-[10vh] backdrop-blur-sm"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#151824]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
              <Search className="h-5 w-5 text-[#635BFF]" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across all meetings, summaries, and spoken transcripts..."
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-3">
              {!searchQuery.trim() ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  Try searching for <span className="font-medium text-[#635BFF]">&ldquo;latency&rdquo;</span>,{" "}
                  <span className="font-medium text-[#635BFF]">&ldquo;Salesforce&rdquo;</span>, or{" "}
                  <span className="font-medium text-[#635BFF]">&ldquo;RBAC&rdquo;</span>.
                </div>
              ) : searching ? (
                <div className="py-10 text-center text-sm text-slate-400">Searching workspace...</div>
              ) : searchHits.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  No matches found for &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {searchHits.map((hit, i) => (
                    <button
                      key={`${hit.meeting_id}-${hit.segment_id || i}`}
                      onClick={() => {
                        setSearchOpen(false);
                        const ts = hit.start_time != null ? `?t=${Math.floor(hit.start_time)}` : "";
                        router.push(`/meetings/${hit.meeting_id}${ts}`);
                      }}
                      className="flex w-full items-start justify-between gap-3 rounded-xl p-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {hit.meeting_title}
                          </span>
                          <span className="rounded-md bg-[#635BFF]/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#635BFF]">
                            {hit.hit_type}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                          {hit.speaker_name && (
                            <span className="font-semibold text-slate-800 dark:text-slate-100">
                              {hit.speaker_name}:{" "}
                            </span>
                          )}
                          {hit.snippet}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-400">
                          <span>{formatMeetingDate(hit.meeting_date)}</span>
                          <span>{platformLabel(hit.platform)}</span>
                          {hit.start_time != null && (
                            <span className="flex items-center gap-1 font-medium text-[#635BFF]">
                              <Clock className="h-3 w-3" />
                              {formatTimestamp(hit.start_time)}
                            </span>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Live Bot Placeholder Modal */}
      {liveBotOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setLiveBotOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#151824]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#635BFF]/10 text-[#635BFF]">
                  <Video className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Add Fred to Live Meeting
                  </h3>
                  <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                    Coming Soon
                  </span>
                </div>
              </div>
              <button
                onClick={() => setLiveBotOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              Real-time bot joining for Zoom, Google Meet, and Microsoft Teams is scheduled for an upcoming release.
            </p>
            <form onSubmit={handleJoinLive} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Meeting URL (Zoom / Meet / Teams)
                </label>
                <input
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://meet.google.com/abc-defg-hij"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLiveBotOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5249F5]"
                >
                  <Plus className="h-4 w-4" />
                  Request Early Access
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
