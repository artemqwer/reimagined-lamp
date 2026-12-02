"use client";

import { useEffect, useState, type FormEvent } from "react";
import { fmtMs } from "../_data/constants";

export type ReportView = {
  start: number;
  end: number;
  granularity: "days" | "weeks" | "months";
  metric: string;
};

type SavedReport = ReportView & { name: string };

function isSavedReport(value: unknown): value is SavedReport {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<SavedReport>;
  return (
    typeof item.name === "string" &&
    item.name.trim().length > 0 &&
    item.name.length <= 40 &&
    typeof item.start === "number" &&
    Number.isFinite(new Date(item.start).getTime()) &&
    typeof item.end === "number" &&
    Number.isFinite(new Date(item.end).getTime()) &&
    item.start <= item.end &&
    (item.granularity === "days" ||
      item.granularity === "weeks" ||
      item.granularity === "months") &&
    typeof item.metric === "string"
  );
}

const CAPACITY = 8;

export default function SavedReports({
  connector,
  view,
  onApply,
}: {
  connector: string;
  view: ReportView;
  onApply: (report: ReportView) => void;
}) {
  const key = `mf_saved_reports:${connector}`;
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      setReports(Array.isArray(raw) ? raw.filter(isSavedReport).slice(0, CAPACITY) : []);
    } catch {
      setNotice("Saved reports are unavailable in this browser.");
    }
  }, [key]);

  function update(next: SavedReport[], message: string) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setReports(next);
      setNotice(message);
      return true;
    } catch {
      setNotice("Could not update saved reports in this browser.");
      return false;
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const label = name.trim();
    if (!label) return;
    const prior = reports.filter((item) => item.name.toLowerCase() !== label.toLowerCase());
    if (prior.length >= CAPACITY) {
      setNotice("Remove a saved report to make room.");
      return;
    }
    if (update([{ ...view, name: label }, ...prior], `Saved ${label}.`)) setName("");
  }

  return (
    <details className="card-elevate report-block saved-reports">
      <summary className="report-section-heading">
        <span>
          <strong>Saved reports</strong>
          <small>Reuse dates, metric and grouping on this browser.</small>
        </span>
        <span className="workspace-control">
          {reports.length}/{CAPACITY}
        </span>
      </summary>
      <div className="saved-report-body">
        <form onSubmit={save} className="flex flex-wrap items-center gap-2">
          <input
            aria-label="Report name"
            className="workspace-input min-w-0 flex-1 px-2.5 py-2 text-[12px]"
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            maxLength={40}
            placeholder="Report name"
          />
          <button type="submit" className="workspace-control" disabled={!name.trim()}>
            Save current view
          </button>
        </form>
        {reports.length > 0 && (
          <ul className="divide-y divide-zinc-800">
            {reports.map((entry) => (
              <li key={entry.name} className="flex flex-wrap items-center gap-2 py-2">
                <span className="min-w-0 flex-1 break-words">
                  <strong className="block text-[12px]">{entry.name}</strong>
                  <small className="block text-[10px] text-zinc-400">
                    {fmtMs(entry.start)} – {fmtMs(entry.end)} · {entry.granularity}
                  </small>
                </span>
                <button
                  type="button"
                  className="workspace-control"
                  onClick={() => {
                    onApply(entry);
                    setNotice(`Opened ${entry.name}.`);
                  }}
                >
                  Open
                </button>
                <button
                  type="button"
                  className="workspace-control"
                  aria-label={`Remove ${entry.name}`}
                  onClick={() =>
                    update(
                      reports.filter((report) => report !== entry),
                      `Removed ${entry.name}.`,
                    )
                  }
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        {notice && (
          <p role="status" className="text-[11px] text-zinc-400">
            {notice}
          </p>
        )}
      </div>
    </details>
  );
}
