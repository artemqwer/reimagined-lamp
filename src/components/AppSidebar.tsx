"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { Session } from "@/lib/auth";
import { createClient } from "@/lib/supabase";
import { useCrossFilter } from "@/lib/store";
import {
  CONNECTORS,
  connectedConnectorsRaw,
  connectorHasFeature,
  connectorSlug,
  type ConnectorId,
} from "@/lib/connectors";
import ConnectorBrandIcon from "@/components/ConnectorBrandIcon";
import PreferencesMenu from "@/components/PreferencesMenu";

// Icons — lucide-style 15px strokes
const I = {
  width: 15,
  height: 15,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function ConnectorIcon({ id }: { id: ConnectorId }) {
  if (id === "google_ads") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/google-ads.png" alt="" className="w-3.5 h-3.5 object-contain" />;
  }
  return <ConnectorBrandIcon id={id} size={15} />;
}

export default function AppSidebar({
  session,
  onLogout,
  mobileOpen,
  onMobileOpen,
  onMobileClose,
}: {
  session?: Session | null;
  onLogout?: () => void;
  mobileOpen?: boolean;
  onMobileOpen?: () => void;
  onMobileClose?: () => void;
}) {
  const pathname = usePathname();
  const report = useSearchParams().get("report");
  const setActiveConnector = useCrossFilter((s) => s.setActiveConnector);
  const connectorConfigs = useCrossFilter((s) => s.connectorConfigs);
  const connectorsVersion = useCrossFilter((s) => s.connectorsVersion);
  const [platforms, setPlatforms] = useState<ConnectorId[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const raw = sessionStorage.getItem("mf_view_as_connectors");
      if (sessionStorage.getItem("mf_view_as") && raw) {
        try {
          const ids = JSON.parse(raw) as ConnectorId[];
          if (Array.isArray(ids) && ids.length) {
            setPlatforms(ids);
            return;
          }
        } catch {
          /* fall through */
        }
      }
    }
    if (typeof document !== "undefined" && document.cookie.includes("mf_shot=1")) {
      setPlatforms(["ga4"]);
      return;
    }
    createClient()
      .auth.getUser()
      .then(({ data: { user } }) => setPlatforms(connectedConnectorsRaw(user)));
  }, [connectorsVersion]);

  const showSmartGoals = platforms.some((id) =>
    connectorHasFeature("smartGoals", connectorConfigs[id]),
  );
  const showOptimizer = platforms.some((id) =>
    connectorHasFeature("optimizer", connectorConfigs[id]),
  );

  const currentPlatform = platforms.find((id) => pathname === `/${connectorSlug(id)}`);
  const reportPlatform = currentPlatform ?? platforms[0];
  const reportPath = reportPlatform ? `/${connectorSlug(reportPlatform)}` : "";
  const nav = [
    ...(showOptimizer ? [{ label: "AI decisions", href: "/ai-optimizer", icon: "wand" }] : []),
    ...(reportPlatform
      ? [
          {
            label: "Overview",
            href: reportPath,
            icon: "grid",
            brand: reportPlatform,
            report: null,
          },
          {
            label: "Analytics",
            href: `${reportPath}?report=analytics`,
            icon: "chart",
            report: "analytics",
          },
          {
            label: "Audience",
            href: `${reportPath}?report=audience`,
            icon: "users",
            report: "audience",
          },
        ]
      : []),
    ...(showSmartGoals ? [{ label: "Goals & signals", href: "/smart-goals", icon: "chart" }] : []),
  ] as { label: string; href: string; icon: string; brand?: ConnectorId; report?: string | null }[];

  const itemCls = (active: boolean) => `workspace-nav-item ${active ? "is-active" : ""}`;

  const sideLabel = "workspace-side-label";

  const content = (
    <aside className="workspace-sidebar scrollbar-none">
      {/* Brand */}
      <Link href="/" className="workspace-brand" onClick={onMobileClose}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/metricforge-logo.png"
          alt="MetricForge"
          width={30}
          height={30}
          className="object-contain"
        />
        <span className="workspace-wordmark">MetricForge</span>
      </Link>

      <button
        type="button"
        className="workspace-rail-toggle"
        aria-label="Open navigation"
        aria-expanded={mobileOpen}
        aria-controls="workspace-mobile-nav"
        onClick={onMobileOpen}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/metricforge-logo.png" alt="" width={30} height={30} />
      </button>

      {/* Workspace switch */}
      <div className="workspace-switch">
        <div className="workspace-switch-avatar">
          {(session?.name ?? "W").slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-semibold text-zinc-100 truncate leading-tight">
            {session?.name ?? "Workspace"}
          </p>
          <p className="text-[10.5px] text-zinc-500 truncate">Growth workspace</p>
        </div>
      </div>

      {/* Workspace nav */}
      <p className={sideLabel}>Workspace</p>
      <nav className="workspace-nav" aria-label="Main navigation">
        {nav.map((item) => {
          const active =
            item.report === undefined
              ? pathname === item.href
              : pathname === reportPath &&
                (item.report === null
                  ? report !== "analytics" && report !== "audience"
                  : report === item.report);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                if (item.brand) setActiveConnector(item.brand);
                onMobileClose?.();
              }}
              className={itemCls(active)}
              aria-current={active ? "page" : undefined}
              aria-label={item.label}
              title={item.label}
            >
              <span className="shrink-0 opacity-90">
                {item.icon === "grid" ? (
                  <svg {...I}>
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <path d="M3 10h18m-11 0v11" />
                  </svg>
                ) : item.icon === "users" ? (
                  <svg {...I}>
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M16 3.1a4 4 0 0 1 0 7.8" />
                  </svg>
                ) : item.icon === "chart" ? (
                  <svg {...I}>
                    <path d="M3 3v18h18" />
                    <path d="m7 14 3-3 3 2 5-6" />
                  </svg>
                ) : (
                  <svg {...I}>
                    <rect x="3" y="3" width="10" height="10" rx="2" />
                    <path d="M17 3h4v4h-4zM17 13l4 8M17 13h4" />
                  </svg>
                )}
              </span>
              <span className="workspace-nav-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Connected sources */}
      {platforms.length > 0 && (
        <>
          <p className={sideLabel}>Connected sources</p>
          <div className="workspace-source-list space-y-0.5 mb-4">
            {platforms.map((id) => {
              const href = `/${connectorSlug(id)}`;
              const active = pathname === href;
              return (
                <Link
                  key={id}
                  href={href}
                  onClick={() => {
                    setActiveConnector(id);
                    onMobileClose?.();
                  }}
                  className={itemCls(active)}
                >
                  <ConnectorIcon id={id} />
                  <span className="truncate">{CONNECTORS[id].label}</span>
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[var(--brand-fg)]" />
                </Link>
              );
            })}
          </div>
          <Link
            href="/data-sources"
            onClick={onMobileClose}
            className="workspace-nav-item workspace-source-link mb-6"
          >
            <svg {...I}>
              <path d="M12 5v14M5 12h14" />
            </svg>
            Connect a source
          </Link>
        </>
      )}

      {/* A real entry point to the AI workflow, not a scheduled-digest promise. */}
      <div className="workspace-brief workspace-ai-brief">
        <div className="w-7 h-7 rounded-lg bg-violet-500/15 text-violet-300 grid place-items-center mb-2">
          <svg {...I}>
            <path d="M12 1.5C12.5 7.5 16.5 11.5 22.5 12C16.5 12.5 12.5 16.5 12 22.5C11.5 16.5 7.5 12.5 1.5 12C7.5 11.5 11.5 7.5 12 1.5Z" />
          </svg>
        </div>
        <p className="text-[12.5px] font-semibold text-zinc-100">AI decision layer</p>
        <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
          Detect wasted spend, find growth opportunities and choose your next move.
        </p>
        <Link
          href="/ai-optimizer"
          onClick={onMobileClose}
          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-violet-300 mt-2.5 hover:text-violet-200 transition"
        >
          Open AI decisions
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </Link>
      </div>

      {/* Bottom */}
      <div className="workspace-sidebar-footer">
        <Link
          href="/profile"
          onClick={onMobileClose}
          className={itemCls(pathname === "/profile")}
          aria-label="Settings"
          title="Settings"
        >
          <svg {...I} viewBox="-1 -1 26 26" className="shrink-0 overflow-visible">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span className="workspace-nav-label">Settings</span>
        </Link>
        {session?.isAdmin && (
          <Link
            href="/admin"
            onClick={onMobileClose}
            className={itemCls(pathname === "/admin")}
            aria-label="Control Room"
            title="Control Room"
          >
            <svg {...I}>
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M3 9h18M9 21V9" />
            </svg>
            <span className="workspace-nav-label">Control Room</span>
          </Link>
        )}
        <div className="workspace-profile-row flex flex-wrap items-center gap-2.5 px-2 py-2">
          {session?.avatar ? (
            <img
              src={session.avatar}
              alt={session.name}
              className="w-8 h-8 rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="workspace-avatar">
              {(session?.name ?? "U").slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-zinc-100 truncate leading-tight">
              {session?.name ?? "User"}
            </p>
            <p className="text-[10.5px] text-zinc-500 truncate">{session?.email ?? ""}</p>
          </div>
          <PreferencesMenu />
          {onLogout && (
            <button
              onClick={onLogout}
              title="Sign out"
              className="w-8 h-8 shrink-0 rounded-lg grid place-items-center text-zinc-600 hover:text-red-400 transition"
            >
              <svg {...I}>
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          )}
        </div>
        <Link
          href="/profile"
          className="workspace-rail-profile workspace-avatar"
          aria-label="My profile"
          title="My profile"
        >
          {(session?.name ?? "U").slice(0, 2).toUpperCase()}
        </Link>
      </div>
    </aside>
  );

  return (
    <>
      <div className="workspace-sidebar-column" inert={mobileOpen || undefined}>
        {content}
      </div>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 workspace-drawer-surface bg-black/50 backdrop-blur-sm z-50 transition-opacity duration-300 ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onMobileClose}
      />
      <div
        id="workspace-mobile-nav"
        role="dialog"
        aria-label="Navigation"
        aria-modal={mobileOpen || undefined}
        inert={!mobileOpen}
        className={`workspace-drawer-surface fixed inset-y-0 left-0 z-[60] transition-transform duration-300 ease-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {mobileOpen && (
          <>
            <button
              type="button"
              className="workspace-control workspace-drawer-close"
              aria-label="Close navigation"
              onClick={onMobileClose}
            >
              <svg {...I} aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
            {content}
          </>
        )}
      </div>
    </>
  );
}
