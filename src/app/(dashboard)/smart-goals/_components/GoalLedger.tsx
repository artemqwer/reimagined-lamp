"use client";

import { useRef, useState } from "react";
import type { GoalConfig, GoalStatus, HealthSummary } from "@/lib/smartGoals";
import type { GoalMetricDef } from "@/lib/smartGoalMetrics";
import type { SeriesPoint } from "@/lib/smartGoalsData";

export const COLOR_PALETTE = [
  "var(--brand)",
  "#EF4444",
  "#8B5CF6",
  "#009966",
  "#F59E0B",
  "#0EA5E9",
];

function formatGoal(value: number | null, definition: GoalMetricDef) {
  if (value === null) return "—";
  const text = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);
  if (definition.format === "money") return value < 0 ? `−$${text.slice(1)}` : `$${text}`;
  if (definition.format === "percent") return `${text}%`;
  if (definition.format === "ratio") return `${text}×`;
  return text;
}

function statusLabel(status: GoalStatus) {
  if (status.kind === "result") return status.achieved ? "Achieved" : "Missed target";
  if (status.state === "ahead") return "Ahead";
  return status.onTrack ? "On track" : "Needs attention";
}

function isOnTrack(status: GoalStatus) {
  return status.kind === "result" ? status.achieved : status.onTrack;
}

export default function GoalLedger({
  statuses,
  metrics,
  health,
  config,
  focus,
  selected,
  history,
  completed,
  onSelect,
  onReorder,
}: {
  statuses: GoalStatus[];
  metrics: GoalMetricDef[];
  health: HealthSummary;
  config: GoalConfig[];
  focus: string | null;
  selected: string | null;
  history: SeriesPoint[];
  completed: boolean;
  onSelect: (metric: string) => void;
  onReorder: (from: string, to: string) => void;
}) {
  const [attentionOnly, setAttentionOnly] = useState(false);
  const dragging = useRef<string | null>(null);
  const detail = useRef<HTMLElement>(null);
  const targets = new Map(metrics.map((metric) => [metric.key, metric]));
  const visible = attentionOnly ? statuses.filter((status) => !isOnTrack(status)) : statuses;
  const goal = statuses.find((status) => status.metric === selected);
  const definition = selected ? targets.get(selected) : undefined;
  const measured = history
    .filter((item) => item.elapsed && item.value !== null)
    .slice()
    .reverse();

  return (
    <>
      <div className="goal-totals" aria-label="Goal totals">
        <div>
          <span>Tracked</span>
          <strong>{health.total}</strong>
        </div>
        <div>
          <span>{completed ? "Achieved" : "On track"}</span>
          <strong>{health.met}</strong>
        </div>
        <div>
          <span>Needs attention</span>
          <strong>{health.total - health.met}</strong>
        </div>
      </div>
      <div className="goal-ledger">
        <section className="card-elevate goal-ledger-list" aria-labelledby="goal-list-title">
          <header>
            <h2 id="goal-list-title">Targets</h2>
            <label>
              <input
                type="checkbox"
                checked={attentionOnly}
                onChange={(event) => setAttentionOnly(event.currentTarget.checked)}
              />{" "}
              Needs attention only
            </label>
          </header>
          {visible.length === 0 && (
            <p className="goal-ledger-empty">All targets are on track for this period.</p>
          )}
          {visible.map((status) => {
            const metric = targets.get(status.metric);
            if (!metric) return null;
            const color = config.find((item) => item.metric === status.metric)?.color;
            return (
              <button
                key={status.metric}
                type="button"
                aria-pressed={status.metric === selected}
                draggable={!completed && !attentionOnly}
                onDragStart={() => {
                  dragging.current = status.metric;
                }}
                onDragEnd={() => {
                  dragging.current = null;
                }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragging.current && dragging.current !== status.metric)
                    onReorder(dragging.current, status.metric);
                  dragging.current = null;
                }}
                onClick={() => {
                  onSelect(status.metric);
                  if (window.matchMedia("(max-width: 940px)").matches)
                    detail.current?.scrollIntoView({ block: "start" });
                }}
                className="goal-ledger-row"
              >
                <span className="goal-ledger-title">
                  <span className="goal-ledger-dot" style={{ backgroundColor: color }} />
                  <span>
                    {metric.label}
                    {focus === status.metric && <small>AI focus</small>}
                  </span>
                </span>
                <span className="goal-ledger-value">
                  <strong>{formatGoal(status.actual, metric)}</strong>
                  <small>of {formatGoal(status.target, metric)}</small>
                </span>
                <span className={isOnTrack(status) ? "text-emerald-400" : "text-amber-400"}>
                  {statusLabel(status)}
                </span>
              </button>
            );
          })}
        </section>
        <section
          ref={detail}
          className="card-elevate goal-ledger-detail"
          aria-label="Selected target details"
        >
          {goal && definition ? (
            <>
              <header>
                <p className="workspace-overline">Target details</p>
                <h2>{definition.label}</h2>
              </header>
              <dl className="goal-ledger-metrics">
                <div>
                  <dt>Actual</dt>
                  <dd>{formatGoal(goal.actual, definition)}</dd>
                </div>
                <div>
                  <dt>Target</dt>
                  <dd>{formatGoal(goal.target, definition)}</dd>
                </div>
                {goal.kind === "pace" && goal.pacePct !== null && (
                  <div>
                    <dt>Expected by now</dt>
                    <dd>{formatGoal(goal.expected, definition)}</dd>
                  </div>
                )}
              </dl>
              <details className="goal-history" open>
                <summary>Progress history</summary>
                {measured.length ? (
                  <div className="report-period-scroll">
                    <table className="report-period-table">
                      <thead>
                        <tr>
                          <th scope="col">Period</th>
                          <th scope="col">Actual</th>
                          {definition.accumulation === "cumulative" && (
                            <th scope="col">Expected</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {measured.map((point) => (
                          <tr key={point.key}>
                            <th scope="row">{point.key}</th>
                            <td>{formatGoal(point.value, definition)}</td>
                            {definition.accumulation === "cumulative" && (
                              <td>{formatGoal(point.pace, definition)}</td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="goal-ledger-empty">No elapsed data for this target yet.</p>
                )}
              </details>
            </>
          ) : (
            <p className="goal-ledger-empty">Select a target to see its progress.</p>
          )}
        </section>
      </div>
    </>
  );
}
