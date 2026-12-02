"use client";

import Link from "next/link";
import type { AiInsight } from "../_data/constants";

type AiDecisionBriefProps = {
  insights: AiInsight[];
  loading: boolean;
  analysisPeriod: string;
  onGenerate: () => void;
  onDiscuss: (question: string) => void;
};

export default function AiDecisionBrief({
  insights,
  loading,
  analysisPeriod,
  onGenerate,
  onDiscuss,
}: AiDecisionBriefProps) {
  return (
    <section className="ai-decision-brief" aria-labelledby="ai-decision-title">
      <div className="ai-decision-heading">
        <div className="ai-decision-intro">
          <span className="ai-decision-mark" aria-hidden="true">
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z" />
            </svg>
          </span>
          <div>
            <div className="ai-decision-kicker-row">
              <span className="ai-decision-kicker">METRICFORGE INTELLIGENCE</span>
              <span className="ai-decision-period">{analysisPeriod}</span>
            </div>
            <h2 id="ai-decision-title">Your next best moves, backed by evidence.</h2>
            <p>
              AI reads across campaigns, audiences, devices and goals to surface what needs your
              attention — not another chart to interpret.
            </p>
          </div>
        </div>
        <div className="ai-decision-actions">
          <button
            type="button"
            className="ai-decision-primary"
            onClick={onGenerate}
            disabled={loading}
          >
            {loading
              ? "Reading your data…"
              : insights.length
                ? "Refresh brief"
                : "Generate AI brief"}
          </button>
          <Link href="/ai-optimizer" className="ai-decision-secondary">
            Open action queue <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>

      {loading && (
        <div className="ai-decision-grid" aria-label="Generating AI decision brief">
          {[0, 1, 2].map((item) => (
            <div className="ai-decision-card ai-decision-skeleton" key={item}>
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
      )}

      {!loading && insights.length > 0 && (
        <div className="ai-decision-grid">
          {insights.slice(0, 3).map((insight, index) => {
            const isError = insight.insight.startsWith("Could not");
            return (
              <article
                className={`ai-decision-card ${isError ? "ai-decision-card-error" : ""}`}
                key={`${insight.insight}-${index}`}
              >
                <div className="ai-decision-card-meta">
                  <span>
                    {isError ? "Analysis status" : `Finding ${String(index + 1).padStart(2, "0")}`}
                  </span>
                  {!isError && insight.confidence && <span>{insight.confidence} confidence</span>}
                </div>
                <h3>{insight.insight}</h3>
                <p>{insight.whyItMatters ?? insight.details ?? insight.action?.[0]}</p>
                {insight.impact && <strong>{insight.impact}</strong>}
                <button
                  type="button"
                  onClick={() =>
                    isError
                      ? onGenerate()
                      : onDiscuss(
                          `Tell me more about this finding: ${insight.insight}. Explain the evidence and what I should do next.`,
                        )
                  }
                >
                  {isError ? "Try again" : "Discuss with AI"} <span aria-hidden="true">→</span>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {!loading && insights.length === 0 && (
        <div className="ai-decision-empty">
          <span>01 · Detect wasted spend</span>
          <span>02 · Find growth opportunities</span>
          <span>03 · Turn findings into actions</span>
        </div>
      )}
    </section>
  );
}
