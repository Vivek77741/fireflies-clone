"use client";

import React from "react";
import { Bell, Moon, Shield, Sun, User } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useToast } from "@/contexts/ToastContext";

export default function SettingsPage() {
  const { dark, toggleTheme } = useTheme();
  const { toast } = useToast();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        Workspace Settings
      </h1>
      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
        Manage your default profile, appearance, and AI notetaker preferences.
      </p>

      <div className="mt-6 space-y-4">
        {/* Profile */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#141724]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <User className="h-4 w-4 text-[#635BFF]" />
            Profile (Default Signed-in User)
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-500">Full Name</label>
              <input
                defaultValue="Vivek"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Email</label>
              <input
                defaultValue="vivek@company.com"
                disabled
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/60"
              />
            </div>
          </div>
          <button
            onClick={() => toast("Profile preferences saved locally!")}
            className="mt-4 rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5249F5]"
          >
            Save Profile
          </button>
        </div>

        {/* Appearance */}
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#141724]">
          <div className="flex items-center gap-3">
            {dark ? (
              <Moon className="h-5 w-5 text-[#635BFF]" />
            ) : (
              <Sun className="h-5 w-5 text-amber-500" />
            )}
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Appearance</p>
              <p className="text-xs text-slate-500">
                Currently using {dark ? "Dark Mode" : "Light Mode"} across your workspace.
              </p>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#635BFF] hover:text-[#635BFF] dark:border-slate-700 dark:text-slate-200"
          >
            Toggle {dark ? "Light" : "Dark"} Mode
          </button>
        </div>

        {/* Placeholders */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#141724]">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Bell className="h-4 w-4 text-[#635BFF]" />
              Auto-Join &amp; Email Recaps
            </h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
              Coming Soon
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Configure calendar auto-join rules, post-meeting email recaps, and SSO/SAML security settings in a future release.
          </p>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
            <Shield className="h-4 w-4" />
            SOC2 Type II &amp; OAuth2 Authentication — Coming Soon
          </div>
        </div>
      </div>
    </div>
  );
}
