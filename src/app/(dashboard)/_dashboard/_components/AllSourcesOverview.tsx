"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ConnectorBrandIcon from "@/components/ConnectorBrandIcon";
import { CONNECTORS, CONNECTOR_IDS, connectedConnectorsRaw, connectorSlug } from "@/lib/connectors";
import { createClient } from "@/lib/supabase";
import type { AiInsight } from "../_data/constants";
import AiDecisionBrief from "./AiDecisionBrief";

type SourceRow = {
  date?: string | null;
  clicks?: number;
  impressions?: number;
  spend?: number;
  conversions?: number;
  conversion_value?: number;
};
type SourceData = {
  id: string;
  rows: SourceRow[];
  loading: boolean;
  error?: string;
  demo?: boolean;
};
type MetricTotals = {
  clicks: number;
  impressions: number;
  spend: number;
  conversions: number;
  revenue: number;
};
type WindowKey = "7d" | "14d" | "30d" | "90d";
type TrendMetric = "conversions" | "revenue" | "spend" | "clicks";

const DEMO_SOURCES = ["google_ads", "meta_ads", "ga4", "shopify"];
const OVERVIEW_PALETTE = ["#f3f3f4", "#a9a9ae", "#73737a", "#d1d1d4", "#8d8d94", "#5d5d64"];
const SOURCE_SETTINGS_KEY = "mf_overview_visible_sources";
const TREND_METRICS: { key: TrendMetric; label: string }[] = [
  { key: "conversions", label: "Conversions" },
  { key: "revenue", label: "Revenue" },
  { key: "spend", label: "Spend" },
  { key: "clicks", label: "Sessions / clicks" },
];
const today = () => new Date().toISOString().slice(0, 10);
const dateDaysAgo = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days + 1);
  return d.toISOString().slice(0, 10);
};
const money = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
const number = (n: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);

function totals(rows: SourceRow[]): MetricTotals {
  return rows.reduce<MetricTotals>(
    (sum, row) => ({
      clicks: sum.clicks + (row.clicks ?? 0),
      impressions: sum.impressions + (row.impressions ?? 0),
      spend: sum.spend + (row.spend ?? 0),
      conversions: sum.conversions + (row.conversions ?? 0),
      revenue: sum.revenue + (row.conversion_value ?? 0),
    }),
    { clicks: 0, impressions: 0, spend: 0, conversions: 0, revenue: 0 },
  );
}

export default function AllSourcesOverview({
  aiInsights = [],
  aiInsightsLoading = false,
  onGenerateBrief,
  onDiscussInsight,
  analysisPeriod = "Selected period",
  initialWindowKey = "30d",
  onPeriodChange,
}: {
  aiInsights?: AiInsight[];
  aiInsightsLoading?: boolean;
  onGenerateBrief?: () => void;
  onDiscussInsight?: (question: string) => void;
  analysisPeriod?: string;
  initialWindowKey?: WindowKey;
  onPeriodChange?: (days: number) => void;
}) {
  const [sourceIds, setSourceIds] = useState<string[]>([]);
  const [demo, setDemo] = useState(false);
  const [windowKey, setWindowKey] = useState<WindowKey>(initialWindowKey);
  const [selected, setSelected] = useState("all");
  const [sources, setSources] = useState<SourceData[]>([]);
  const [loadingSources, setLoadingSources] = useState(true);
  const [visibleSourceIds, setVisibleSourceIds] = useState<string[] | null>(null);
  const [sourceSettingsOpen, setSourceSettingsOpen] = useState(false);
  const [trendMetric, setTrendMetric] = useState<TrendMetric>("conversions");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SOURCE_SETTINGS_KEY);
      if (stored) setVisibleSourceIds(JSON.parse(stored) as string[]);
    } catch {
      // Browser storage can be disabled; all sources remain available this visit.
    }
  }, []);

  useEffect(() => {
    const demoOn = document.cookie.split(";").some((part) => part.trim() === "mf_demo=1");
    setDemo(demoOn);
    if (demoOn) {
      setSourceIds(DEMO_SOURCES.filter((id) => CONNECTOR_IDS.includes(id)));
      setLoadingSources(false);
      return;
    }
    let cancelled = false;
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (!cancelled) {
          setSourceIds(connectedConnectorsRaw(data.user));
          setLoadingSources(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingSources(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!sourceIds.length) {
      setSources([]);
      return;
    }
    let cancelled = false;
    const to = today();
    const from = dateDaysAgo(Number(windowKey.slice(0, -1)));
    setSources(sourceIds.map((id) => ({ id, rows: [], loading: true })));
    Promise.all(
      sourceIds.map(async (id) => {
        const query = new URLSearchParams({
          date_from: from,
          date_to: to,
          group_by: "date",
          connector: id,
        });
        try {
          const response = await fetch(`/api/windsor?${query}`, { cache: "no-store" });
          const body = await response.json();
          if (!response.ok) throw new Error(body?.error ?? "Could not load this source.");
          return {
            id,
            rows: Array.isArray(body.data) ? (body.data as SourceRow[]) : [],
            loading: false,
            demo: body.source === "demo",
          };
        } catch (error) {
          return {
            id,
            rows: [],
            loading: false,
            error: error instanceof Error ? error.message : "Could not load this source.",
          };
        }
      }),
    ).then((results) => {
      if (!cancelled) setSources(results);
    });
    return () => {
      cancelled = true;
    };
  }, [sourceIds, windowKey]);

  const configuredSources =
    visibleSourceIds === null
      ? sources
      : sources.filter((source) => visibleSourceIds.includes(source.id));
  const visible =
    selected === "all"
      ? configuredSources
      : configuredSources.filter((source) => source.id === selected);
  const summary = useMemo(() => totals(visible.flatMap((source) => source.rows)), [visible]);
  const loadedCount = configuredSources.filter((source) => !source.loading && !source.error).length;
  const activeSources = visible.filter((source) => source.rows.length > 0).length;
  const trendData = useMemo(() => {
    const points = new Map<string, Record<string, string | number>>();
    for (const source of visible) {
      for (const row of source.rows) {
        if (!row.date) continue;
        const point = points.get(row.date) ?? { date: row.date };
        point[source.id] =
          trendMetric === "revenue"
            ? (row.conversion_value ?? 0)
            : trendMetric === "spend"
              ? (row.spend ?? 0)
              : trendMetric === "clicks"
                ? (row.clicks ?? 0)
                : (row.conversions ?? 0);
        points.set(row.date, point);
      }
    }
    return [...points.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [visible, trendMetric]);

  function toggleSourceVisibility(id: string) {
    const current = visibleSourceIds ?? sourceIds;
    const next = current.includes(id)
      ? current.filter((sourceId) => sourceId !== id)
      : [...current, id];
    setVisibleSourceIds(next);
    try {
      localStorage.setItem(SOURCE_SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // Keep the selection for the current page even if storage is unavailable.
    }
    if (selected === id && !next.includes(id)) setSelected("all");
  }

  function showAllSources() {
    setVisibleSourceIds(null);
    setSelected("all");
    try {
      localStorage.removeItem(SOURCE_SETTINGS_KEY);
    } catch {
      // The current page still returns to the all-sources view.
    }
  }
  const cards = [
    {
      label: "Conversions",
      value: number(summary.conversions),
      note: `${activeSources} sources contributing`,
      icon: "↗",
    },
    {
      label: "Revenue reported",
      value: money(summary.revenue),
      note: "Attributed across connected sources",
      icon: "$",
    },
    {
      label: "Ad spend",
      value: money(summary.spend),
      note: "Across connected ad sources",
      icon: "−",
    },
    {
      label: "Sessions / clicks",
      value: number(summary.clicks),
      note: `${number(summary.impressions)} impressions`,
      icon: "◉",
    },
  ];

  return (
    <main className="all-sources-overview">
      <header className="overview-hero">
        <div>
          <div className="overview-eyebrow">
            <span /> AI DECISION WORKSPACE
          </div>
          <h1>Know what to do next.</h1>
          <p>
            Start with the decisions that matter, then drill into the channels and numbers behind
            them.
          </p>
        </div>
        <div className="overview-toolbar">
          <label className="overview-period-label" htmlFor="overview-period">
            Period
          </label>
          <select
            id="overview-period"
            value={windowKey}
            onChange={(event) => {
              const next = event.target.value as WindowKey;
              setWindowKey(next);
              onPeriodChange?.(Number(next.slice(0, -1)));
            }}
          >
            <option value="7d">Last 7 days</option>
            <option value="14d">Last 14 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
      </header>

      {onGenerateBrief && onDiscussInsight && (
        <AiDecisionBrief
          insights={aiInsights}
          loading={aiInsightsLoading}
          analysisPeriod={analysisPeriod}
          onGenerate={onGenerateBrief}
          onDiscuss={onDiscussInsight}
        />
      )}

      <section className="overview-source-strip" aria-label="Data sources">
        <div className="overview-source-strip-copy">
          <strong>
            {loadingSources
              ? "Finding your sources…"
              : `${configuredSources.length} of ${sourceIds.length} sources`}
          </strong>
          <span>{demo ? "Demo workspace · sample data" : "Connected accounts · same period"}</span>
        </div>
        <div className="overview-source-chips">
          <button
            type="button"
            className={selected === "all" ? "is-selected" : ""}
            onClick={() => setSelected("all")}
          >
            All sources
          </button>
          {configuredSources.map((source) => {
            const id = source.id;
            return (
              <button
                key={id}
                type="button"
                className={selected === id ? "is-selected" : ""}
                onClick={() => setSelected(id)}
              >
                <ConnectorBrandIcon id={id} size={15} />
                {CONNECTORS[id]?.label ?? id}
              </button>
            );
          })}
          {!!sourceIds.length && (
            <div className="overview-source-settings">
              <button
                type="button"
                className={sourceSettingsOpen ? "is-selected" : ""}
                aria-expanded={sourceSettingsOpen}
                aria-controls="overview-source-settings-panel"
                onClick={() => setSourceSettingsOpen((open) => !open)}
              >
                <span aria-hidden="true">⚙</span> Sources
              </button>
              {sourceSettingsOpen && (
                <div id="overview-source-settings-panel" className="overview-source-settings-panel">
                  <div className="overview-source-settings-heading">
                    <div>
                      <strong>Sources in overview</strong>
                      <small>Choose which channels to include.</small>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSourceSettingsOpen(false)}
                      aria-label="Close source settings"
                    >
                      ×
                    </button>
                  </div>
                  <div className="overview-source-settings-list">
                    {sourceIds.map((id) => (
                      <label key={id}>
                        <input
                          type="checkbox"
                          checked={visibleSourceIds === null || visibleSourceIds.includes(id)}
                          onChange={() => toggleSourceVisibility(id)}
                        />
                        <ConnectorBrandIcon id={id} size={16} />
                        <span>{CONNECTORS[id]?.label ?? id}</span>
                      </label>
                    ))}
                  </div>
                  <button type="button" className="overview-show-all" onClick={showAllSources}>
                    Show all sources
                  </button>
                </div>
              )}
            </div>
          )}
          {!sourceIds.length && !loadingSources && (
            <Link href="/data-sources">
              Connect your first source <span aria-hidden="true">↗</span>
            </Link>
          )}
        </div>
      </section>

      <section className="overview-trend-section" aria-label="Performance over time">
        <div className="overview-trend-heading">
          <div>
            <span className="overview-section-kicker">PERFORMANCE</span>
            <h2>Performance over time</h2>
            <p>Compare the daily trend for the sources included above.</p>
          </div>
          <label className="overview-metric-select">
            <span>Metric</span>
            <select
              value={trendMetric}
              onChange={(event) => setTrendMetric(event.target.value as TrendMetric)}
            >
              {TREND_METRICS.map((metric) => (
                <option key={metric.key} value={metric.key}>
                  {metric.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {visible.length > 0 && trendData.length > 0 ? (
          <div className="overview-trend-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 12, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#ffffff0d" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(date) =>
                    new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  }
                  tick={{ fill: "#77777f", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                />
                <YAxis
                  tick={{ fill: "#77777f", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                  tickFormatter={(value) =>
                    trendMetric === "revenue" || trendMetric === "spend"
                      ? `$${number(value)}`
                      : number(value)
                  }
                />
                <Tooltip
                  contentStyle={{
                    background: "#171719",
                    border: "1px solid #ffffff1a",
                    borderRadius: 9,
                    color: "#eee",
                    fontSize: 11,
                  }}
                  labelStyle={{ color: "#999", marginBottom: 5 }}
                  labelFormatter={(date) =>
                    new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })
                  }
                  formatter={(value, name) => [
                    trendMetric === "revenue" || trendMetric === "spend"
                      ? money(Number(value))
                      : number(Number(value)),
                    CONNECTORS[String(name)]?.label ?? String(name),
                  ]}
                />
                {visible
                  .filter((source) => !source.error && !source.loading)
                  .map((source, index) => (
                    <Line
                      key={source.id}
                      type="monotone"
                      dataKey={source.id}
                      name={source.id}
                      stroke={
                        CONNECTORS[source.id]?.color ||
                        OVERVIEW_PALETTE[index % OVERVIEW_PALETTE.length]
                      }
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      connectNulls
                    />
                  ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="overview-chart-empty">
            {visible.length
              ? "Waiting for source data…"
              : "Select at least one source to see its trend."}
          </div>
        )}
        <div className="overview-chart-legend">
          {visible
            .filter((source) => !source.error && !source.loading)
            .map((source, index) => (
              <span key={source.id}>
                <i
                  style={{
                    background:
                      CONNECTORS[source.id]?.color ||
                      OVERVIEW_PALETTE[index % OVERVIEW_PALETTE.length],
                  }}
                />
                {CONNECTORS[source.id]?.label ?? source.id}
              </span>
            ))}
        </div>
      </section>

      <div className="overview-stat-grid">
        {cards.map((card, index) => (
          <article key={card.label} className={`overview-stat overview-stat-${index}`}>
            <div className="overview-stat-head">
              <span>{card.label}</span>
              <i aria-hidden="true">{card.icon}</i>
            </div>
            <strong>{loadingSources || sources.some((s) => s.loading) ? "—" : card.value}</strong>
            <small>{card.note}</small>
          </article>
        ))}
      </div>

      <section className="overview-section">
        <div className="overview-section-heading">
          <div>
            <span className="overview-section-kicker">CHANNEL MIX</span>
            <h2>How each source contributes</h2>
            <p>Compare attributed results side by side. Select a source above to focus the view.</p>
          </div>
          <span className="overview-availability">
            {loadedCount} of {sourceIds.length} loaded
          </span>
        </div>
        <div className="overview-source-list">
          {visible.map((source) => {
            const t = totals(source.rows);
            const conversionShare = summary.conversions ? t.conversions / summary.conversions : 0;
            const isCostFree = !CONNECTORS[source.id]?.hasCost;
            return (
              <article key={source.id} className="overview-source-row">
                <div className="overview-source-name">
                  <span className="overview-brand-tile">
                    <ConnectorBrandIcon id={source.id} size={20} />
                  </span>
                  <div>
                    <strong>{CONNECTORS[source.id]?.label ?? source.id}</strong>
                    <small>
                      {source.loading
                        ? "Syncing this period…"
                        : source.error
                          ? "Needs attention"
                          : source.rows.length
                            ? `${source.rows.length} daily records`
                            : "No activity in this period"}
                    </small>
                  </div>
                </div>
                {source.error ? (
                  <p className="overview-source-error">{source.error}</p>
                ) : (
                  <>
                    <div className="overview-source-metric">
                      <small>Conversions</small>
                      <strong>{source.loading ? "—" : number(t.conversions)}</strong>
                      <span className="overview-share-track">
                        <i
                          style={{
                            width: `${Math.min(100, conversionShare * 100)}%`,
                          }}
                        />
                      </span>
                      <em>
                        {source.loading ? "" : `${(conversionShare * 100).toFixed(0)}% of total`}
                      </em>
                    </div>
                    <div className="overview-source-metric">
                      <small>{isCostFree ? "Attributed sales" : "Spend"}</small>
                      <strong>
                        {source.loading ? "—" : money(isCostFree ? t.revenue : t.spend)}
                      </strong>
                      <span className="overview-source-submetric">
                        {isCostFree
                          ? `${number(t.clicks)} sessions / items`
                          : `${money(t.revenue)} attributed revenue`}
                      </span>
                    </div>
                    <Link
                      className="overview-source-open"
                      href={`/${connectorSlug(source.id)}`}
                      aria-label={`Open ${CONNECTORS[source.id]?.label ?? source.id} dashboard`}
                    >
                      Explore <span aria-hidden="true">↗</span>
                    </Link>
                  </>
                )}
              </article>
            );
          })}
          {!loadingSources && !configuredSources.length && sourceIds.length > 0 && (
            <div className="overview-empty">
              <strong>No sources selected</strong>
              <p>Choose the sources you want included in this overview.</p>
              <button type="button" onClick={showAllSources}>
                Show all sources
              </button>
            </div>
          )}
          {!loadingSources && !sourceIds.length && (
            <div className="overview-empty">
              <strong>No connected sources yet</strong>
              <p>Connect an account to bring all your performance into one view.</p>
              <Link href="/data-sources">
                Browse data sources <span aria-hidden="true">→</span>
              </Link>
            </div>
          )}
        </div>
      </section>
      <footer className="overview-footnote">
        <span className="overview-live-dot" /> Data shown for{" "}
        {dateDaysAgo(Number(windowKey.slice(0, -1)))} – {today()} · Metrics are summed from source
        reports; attribution can overlap between platforms.
      </footer>
    </main>
  );
}
