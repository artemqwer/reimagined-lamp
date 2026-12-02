"use client";

import WorkspaceHeading from "@/components/WorkspaceHeading";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface PendingInvite {
  from_id: string;
  from_name: string;
  from_email: string;
  created_at: string;
}

export default function InvitesPage() {
  const router = useRouter();
  const [invites, setInvites] = useState<PendingInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadAttempt, retryLoad] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [responseError, setResponseError] = useState(false);
  const [responding, setResponding] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/team/invites", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Invitations unavailable");
        const result = await response.json();
        if (!controller.signal.aborted)
          setInvites(Array.isArray(result.invites) ? result.invites : []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [loadAttempt]);

  const handleRespond = async (from_id: string, action: "accept" | "decline") => {
    setResponding(from_id);
    setResponseError(false);
    try {
      const response = await fetch("/api/team/invites", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from_id, action }),
      });
      if (!response.ok) throw new Error("Invitation update failed");
      setInvites((prev) => prev.filter((invite) => invite.from_id !== from_id));
      if (action === "accept") router.push("/google-ads");
    } catch {
      setResponseError(true);
    } finally {
      setResponding(null);
    }
  };

  return (
    <div className="workspace-page">
      <WorkspaceHeading title="Invitations" description="Review invitations to join a team." />

      {loading && (
        <div className="flex items-center gap-2 text-zinc-500 text-[14px]">
          <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          Loading…
        </div>
      )}

      {!loading && loadError && (
        <div className="workspace-data-error" role="status">
          <span>Could not load invitations.</span>
          <button
            className="workspace-control"
            onClick={() => {
              setLoadError(false);
              setLoading(true);
              retryLoad((attempt) => attempt + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}
      {responseError && (
        <p className="workspace-data-error" role="status">
          Could not update the invitation. Please retry.
        </p>
      )}

      {!loading && !loadError && invites.length === 0 && (
        <div className="card-elevate rounded-2xl shadow-sm p-5 sm:p-10 flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#71717A"
              strokeWidth="1.8"
            >
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <p className="text-[14px] font-medium text-zinc-400">No pending invites</p>
          <p className="text-[12px] text-zinc-500">
            When someone invites you to their team, it will appear here
          </p>
        </div>
      )}

      {!loading && invites.length > 0 && (
        <div className="space-y-3">
          {invites.map((inv) => (
            <div key={inv.from_id} className="card-elevate rounded-2xl shadow-sm p-5">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full bg-[var(--brand)] flex items-center justify-center text-white text-[14px] font-bold shrink-0">
                  {inv.from_name.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold text-zinc-100">{inv.from_name}</p>
                  <p className="text-[12px] text-zinc-500 mb-1">{inv.from_email}</p>
                  <p className="text-[13px] text-zinc-400">Invites you to join their team</p>
                  <p className="text-[11px] text-zinc-600 mt-1">
                    {new Date(inv.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => handleRespond(inv.from_id, "decline")}
                  disabled={responding === inv.from_id}
                  className="flex-1 text-[13px] font-medium border border-zinc-800 text-zinc-400 py-2 rounded-xl hover:bg-zinc-800/60 transition disabled:opacity-50"
                >
                  Decline
                </button>
                <button
                  onClick={() => handleRespond(inv.from_id, "accept")}
                  disabled={responding === inv.from_id}
                  className="flex-1 text-[13px] font-medium bg-[var(--brand)] hover:brightness-110 text-white py-2 rounded-xl transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {responding === inv.from_id && (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  Accept & Join
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
