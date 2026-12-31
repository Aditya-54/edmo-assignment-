"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeftRight, ChevronRight, LogOut } from "lucide-react";
import type { SessionUser } from "@/types/domain";

interface AppHeaderProps {
  user: SessionUser;
  activeNav?: "campaigns" | "detail";
  campaignTitle?: string;
  providerLabel?: string;
}

export function AppHeader({
  user,
  activeNav = "campaigns",
  campaignTitle,
  providerLabel = "Template (offline)",
}: AppHeaderProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function switchRole() {
    setBusy(true);
    const targetEmail =
      user.role === "marketing"
        ? "jordan.lee@example.edu"
        : "maya.patel@example.edu";
    await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail }),
    });
    router.refresh();
    window.location.href = "/campaigns";
  }

  async function signOut() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  return (
    <header className="sticky top-0 z-30 studio-glass-bar">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="font-serif text-2xl font-medium tracking-tight text-ink hover:text-skybrand transition-colors"
          >
            EDMO 360
          </Link>
          <span className="hidden h-4 w-px bg-borderline sm:inline-block" />
          <div className="hidden min-w-0 items-center gap-1.5 text-sm text-ink-muted sm:flex">
            <Link
              href="/campaigns"
              className={`hover:text-ink transition-colors ${
                activeNav === "campaigns" ? "font-medium text-ink" : ""
              }`}
            >
              Connected University
            </Link>
            {campaignTitle ? (
              <>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted/60" />
                <span className="truncate font-medium text-ink max-w-[260px]">
                  {campaignTitle}
                </span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            title="Active text generator implementation"
            className="hidden items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-1 text-xs font-medium text-ink-muted backdrop-blur-md md:inline-flex"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-pass" />
            {providerLabel}
          </span>

          <div className="flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-3 py-1 text-xs backdrop-blur-md">
            <span
              className={`h-2 w-2 rounded-full ${
                user.role === "marketing" ? "bg-pass" : "bg-block"
              }`}
            />
            <span className="font-medium text-ink">{user.name}</span>
            <span className="hidden text-ink-muted sm:inline">
              {user.role === "marketing" ? "Marketing" : "Advisor"}
            </span>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={switchRole}
            className="inline-flex items-center gap-1.5 rounded-full border border-borderline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-skybrand-tint hover:border-skybrand/30 hover:text-skybrand-dark transition-colors disabled:opacity-50"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              Switch to {user.role === "marketing" ? "Advisor" : "Marketing"}
            </span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={signOut}
            title="Sign out"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-borderline bg-surface text-ink-muted hover:text-ink hover:bg-canvas transition-colors disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
