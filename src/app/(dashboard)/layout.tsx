"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import CommandPalette from "@/components/CommandPalette";
import AppSidebar from "@/components/AppSidebar";
import { getSupabaseSession, logoutUser, pendingMfaFactor, type Session } from "@/lib/auth";
import { createClient } from "@/lib/supabase";
import { setCustomConnectors, type CustomConnectorRow } from "@/lib/connectors";
import { useCrossFilter } from "@/lib/store";
import { isPlatformAdmin } from "@/lib/authz";

function WorkspaceSection({ section }: { section: string }) {
  const report = useSearchParams().get("report");
  if (section === "Overview") {
    if (report === "analytics") return "Analytics";
    if (report === "audience") return "Audience";
  }
  return section;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 941px)");
    const onDesktop = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", onDesktop);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [mobileOpen]);
  const router = useRouter();
  const pathname = usePathname();

  // "View as Client" banner — shown app-wide (dashboard, Watchtower, Forge AI …)
  // so the admin always knows whose data they're seeing and can leave. Re-read on
  // navigation because the layout doesn't remount between pages: the admin sets
  // it on /admin and only THEN routes into a dashboard.
  const [viewAsName, setViewAsName] = useState<string | null>(null);
  useEffect(() => {
    try {
      setViewAsName(
        sessionStorage.getItem("mf_view_as") ? sessionStorage.getItem("mf_view_as_name") : null,
      );
    } catch {
      setViewAsName(null);
    }
  }, [pathname]);
  const exitViewAs = () => {
    try {
      sessionStorage.removeItem("mf_view_as");
      sessionStorage.removeItem("mf_view_as_name");
      sessionStorage.removeItem("mf_view_as_connectors");
    } catch {
      /* private mode */
    }
    setViewAsName(null);
    router.push("/admin");
  };

  useEffect(() => {
    // Local design-screenshot mode (never enable on production): a browser-only
    // cookie turns the auth gate off and pretends to be an admin.
    if (typeof document !== "undefined" && document.cookie.includes("mf_shot=1")) {
      setSession({
        email: "shot@metricforge.dev",
        name: "Shot Admin",
        avatar: undefined,
        teamId: null,
        isAdmin: true,
      });
      setChecking(false);
      return;
    }
    getSupabaseSession().then(async (s) => {
      if (!s) {
        router.replace("/login");
        return;
      }
      // 2FA enabled but not yet satisfied this session → finish it on /login.
      const factorId = await pendingMfaFactor();
      if (factorId) {
        router.replace("/login");
        return;
      }
      setSession(s);
      setChecking(false);
    });

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, supabaseSession) => {
      if (!supabaseSession) return;
      const user = supabaseSession.user;
      const name = user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "User";
      const avatar = user.user_metadata?.avatar_url ?? user.user_metadata?.picture;
      const teamId = (user.user_metadata?.team_id as string | undefined) ?? null;
      const isAdmin = isPlatformAdmin(user);
      setSession({ email: user.email!, name, avatar, teamId, isAdmin });
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load admin-added data sources once per session so the sidebar / connector
  // switcher / data-sources page see them without a deploy.
  useEffect(() => {
    fetch("/api/admin/custom-connectors")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { connectors?: CustomConnectorRow[] } | null) => {
        if (Array.isArray(j?.connectors)) setCustomConnectors(j.connectors);
      })
      .catch(() => {});
  }, []);

  // Load the admin's connector display config at the layout so Watchtower and
  // Forge AI honour the "which sections a source appears in" toggles on a fresh
  // page load too.
  const setConnectorConfigs = useCrossFilter((s) => s.setConnectorConfigs);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/connector-config")
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled && j?.configs) setConnectorConfigs(j.configs);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [setConnectorConfigs]);

  const handleLogout = async () => {
    await logoutUser();
    router.replace("/login");
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-[var(--brand)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const sectionOf = (p: string) =>
    p === "/smart-goals"
      ? "Goals & signals"
      : p === "/ai-optimizer"
        ? "AI decisions"
        : p === "/data-sources"
          ? "Pipelines"
          : p === "/admin" || p.startsWith("/admin/")
            ? "Control Room"
            : p === "/profile"
              ? "Settings"
              : p === "/invites"
                ? "Invites"
                : "Overview";

  return (
    <div className="workspace-shell">
      <Suspense>
        <AppSidebar
          session={session}
          onLogout={handleLogout}
          mobileOpen={mobileOpen}
          onMobileOpen={() => setMobileOpen(true)}
          onMobileClose={() => setMobileOpen(false)}
        />
      </Suspense>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-breadcrumb">
            <span className="workspace-breadcrumb-prefix">
              Workspace <span aria-hidden="true">/</span>
            </span>{" "}
            <strong>
              <Suspense fallback={sectionOf(pathname ?? "")}>
                <WorkspaceSection section={sectionOf(pathname ?? "")} />
              </Suspense>
            </strong>
          </div>
          <div className="workspace-actions">
            <button
              onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
              className="workspace-control workspace-top-action"
              aria-label="Search reports and settings"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span className="workspace-top-action-label">Search anything</span>
              <kbd className="workspace-shortcut workspace-top-action-label">⌘ K</kbd>
            </button>
            <div id="workspace-ai-action" />
            <Link
              href="/invites"
              className="workspace-control workspace-icon-control"
              aria-label="Invitations"
              title="Invitations"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0" />
              </svg>
            </Link>
            {session?.avatar ? (
              <img
                src={session.avatar}
                alt={session.name}
                className="workspace-avatar object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="workspace-avatar">
                {(session?.name ?? "U").slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
        </header>

        {viewAsName && (
          <div className="flex items-center justify-center gap-3 flex-wrap bg-[var(--brand)] text-white text-[13px] px-4 py-2 text-center">
            <span>
              Viewing as <span className="font-semibold">{viewAsName}</span> — you are seeing this
              client&rsquo;s live data.
            </span>
            <button
              onClick={exitViewAs}
              className="inline-flex items-center h-[26px] px-3 rounded-md bg-zinc-900/15 hover:bg-zinc-900/25 font-medium transition"
            >
              Exit
            </button>
          </div>
        )}
        <main className="workspace-content">{children}</main>
        <CommandPalette />
      </div>
    </div>
  );
}
