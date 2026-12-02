"use client";

import { useState } from "react";
import { fmtChartMoney, fmtChartNum } from "../_data/constants";

interface PeriodRow {
  date: string;
  visibleTotal: number;
}

export default function TrendBreakdown({
  rows,
  label,
  money,
  granularity,
}: {
  rows: PeriodRow[];
  label: string;
  money: boolean;
  granularity: string;
}) {
  const [baselineIndex, setBaselineIndex] = useState<number | null>(null);
  const [comparisonIndex, setComparisonIndex] = useState<number | null>(null);
  const format = money ? fmtChartMoney : fmtChartNum;
  const values = rows.map((row, index) => {
    const previous = rows[index - 1]?.visibleTotal;
    const change = previous ? ((row.visibleTotal - previous) / Math.abs(previous)) * 100 : null;
    return { ...row, change };
  });
  const latest = values.at(-1);
  const peak = values.reduce<PeriodRow | undefined>(
    (best, row) => (!best || row.visibleTotal > best.visibleTotal ? row : best),
    undefined,
  );
  const first = Math.min(baselineIndex ?? Math.max(values.length - 2, 0), values.length - 1);
  const second = Math.min(comparisonIndex ?? values.length - 1, values.length - 1);
  const baseline = values[first]?.visibleTotal;
  const comparison = values[second]?.visibleTotal;
  const difference = comparison - baseline;
  const percent = (value: number | null) =>
    value === null ? "—" : `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;

  return (
    <section className="card-elevate report-block" id="report-periods">
      <header className="report-section-heading">
        <div>
          <h2>Period breakdown</h2>
          <p>
            {label} by {granularity}, using the active report filters and visible series.
          </p>
        </div>
      </header>
      {latest && peak ? (
        <>
          <dl className="report-stat-grid">
            <div>
              <dt>Latest period · {latest.date}</dt>
              <dd>{format(latest.visibleTotal)}</dd>
            </div>
            <div>
              <dt>Peak period · {peak.date}</dt>
              <dd>{format(peak.visibleTotal)}</dd>
            </div>
            <div>
              <dt>Latest change</dt>
              <dd>{percent(latest.change)}</dd>
            </div>
          </dl>
          {values.length > 1 && (
            <details className="report-comparison">
              <summary>Compare two periods</summary>
              <div className="report-comparison-grid">
                <label>
                  Baseline period
                  <select
                    className="workspace-input"
                    value={first}
                    onChange={(event) => setBaselineIndex(Number(event.currentTarget.value))}
                  >
                    {values.map((row, index) => (
                      <option key={index} value={index}>
                        {row.date}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Comparison period
                  <select
                    className="workspace-input"
                    value={second}
                    onChange={(event) => setComparisonIndex(Number(event.currentTarget.value))}
                  >
                    {values.map((row, index) => (
                      <option key={index} value={index}>
                        {row.date}
                      </option>
                    ))}
                  </select>
                </label>
                <div role="status">
                  <span>Difference</span>
                  <strong>
                    {difference > 0 ? "+" : ""}
                    {format(difference)} ·{" "}
                    {percent(baseline ? (difference / Math.abs(baseline)) * 100 : null)}
                  </strong>
                </div>
              </div>
            </details>
          )}
          <div className="report-period-scroll" tabIndex={0} aria-label="Values by period">
            <table className="report-period-table">
              <thead>
                <tr>
                  <th scope="col">Period</th>
                  <th scope="col">{label}</th>
                  <th scope="col">vs. preceding period</th>
                </tr>
              </thead>
              <tbody>
                {values.map((row) => (
                  <tr key={row.date}>
                    <th scope="row">{row.date}</th>
                    <td>{format(row.visibleTotal)}</td>
                    <td
                      className={
                        row.change === null
                          ? undefined
                          : row.change < 0
                            ? "text-red-400"
                            : row.change > 0
                              ? "text-emerald-400"
                              : undefined
                      }
                    >
                      {percent(row.change)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="px-4 pb-4 text-sm text-zinc-400">No trend data for this period.</p>
      )}
    </section>
  );
}
