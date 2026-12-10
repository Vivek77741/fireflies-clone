import React, { Suspense } from "react";
import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ToastProvider } from "@/contexts/ToastContext";
import AppShell from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "Fireflies.ai — AI Meeting Notes & Interactive Transcripts",
  description:
    "Browse meetings, inspect interactive speaker-labeled transcripts, read AI summaries & action items, and search across conversations.",
  icons: {
    icon: "/fireflies-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <ThemeProvider>
          <ToastProvider>
            <Suspense fallback={<div className="min-h-screen bg-[#F7F8FC] dark:bg-[#0D0F18]" />}>
              <AppShell>{children}</AppShell>
            </Suspense>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
