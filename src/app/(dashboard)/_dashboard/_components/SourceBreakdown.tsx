"use client";

import { useState } from "react";
import { connectorMetricCols, getConnector } from "@/lib/connectors";
import { fmtChartMoney, fmtChartNum } from "../_data/constants";

const RANKING_METRICS = ["clicks", "conv", "revenue", "cost"] as const;
type RankingMetric = (typeof RANKING_METRICS)[number];
type BreakdownRow = { name: string } & Record<RankingMetric, number>;

export default function SourceBreakdown({
  connector,
  rows,
  loading,
}: {
  connector: string;
  rows: BreakdownRow[];
  loading: boolean;
}) {
  const [metric, setMetric] = useState<RankingMetric>("clicks");
  const columns = connectorMetricCols(connector);
  const metrics = RANKING_METRICS.flatMap((key) => {
    const column = columns.find((item) => item.key === key);
    return column ? [{ key, label: column.label }] : [];
  });
  const selected = metrics.find((entry) => entry.key === metric) ?? metrics[0];
  const key = selected.key;
  const format = (value: number) =>
    key === "cost" || key === "revenue" ? fmtChartMoney(value * 1_000) : fmtChartNum(value);
  const ranked = rows.filter((row) => row[key] > 0).sort((a, b) => b[key] - a[key]);
  const total = ranked.reduce((sum, row) => sum + row[key], 0);
  const top = ranked.slice(0, 5);
  const topShare = total ? top.reduce((sum, row) => sum + row[key], 0) / total : 0;

  return (
    <section className="card-elevate workspace-top-sources">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>{getConnector(connector).primaryLabel} ranking</h2>
        <select
          aria-label="Ranking metric"
          className="workspace-control"
          value={key}
          onChange={(event) => {
            const next = metrics.find((entry) => entry.key === event.currentTarget.value);
            if (next) setMetric(next.key);
          }}
        >
          {metrics.map(({ key, label }) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-[var(--border)] py-3">
        <div>
          <dt className="text-[10px] text-zinc-400">Ranked {selected.label.toLowerCase()}</dt>
          <dd className="mt-1 text-[16px] font-semibold tabular-nums">
            {loading ? "—" : format(total)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] text-zinc-400">Share of top {top.length || 5}</dt>
          <dd className="mt-1 text-[16px] font-semibold tabular-nums">
            {loading || !total ? "—" : `${(topShare * 100).toFixed(1)}%`}
          </dd>
        </div>
      </dl>

      {loading ? (
        <p role="status">Loading ranking…</p>
      ) : top.length ? (
        <ul>
          {top.map((row) => {
            const share = row[key] / total;
            return (
              <li key={row.name}>
                <div>
                  <span>{row.name}</span>
                  <strong className="shrink-0 tabular-nums">
                    {format(row[key])} · {(share * 100).toFixed(1)}%
                  </strong>
                </div>
                <span className="workspace-source-track" aria-hidden="true">
                  <span style={{ width: `${share * 100}%` }} />
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>No {selected.label.toLowerCase()} in this period.</p>
      )}
      <a className="workspace-control" href="#report-breakdown">
        Open detailed tables
      </a>
    </section>
  );
}
