"use client";

import React from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface KpiCardProps {
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  value: string;
  delta: string;
  up: boolean;
  spark: { v: number; date: string }[];
  desc: string;
  hoverFmt: (v: number) => string;
}

export default function KpiCard({
  label,
  shortLabel,
  icon,
  value,
  delta,
  up,
  spark,
  desc,
  hoverFmt,
}: KpiCardProps) {
  const color = up ? "#22C55E" : "#EF4444";

  return (
    <article title={desc} className="kpi-tile relative px-[15px] pt-4 pb-[13px] min-w-0">
      <div className="flex items-center justify-between text-zinc-400 text-[11px]">
        <span className="truncate pr-2">
          {shortLabel ? (
            <>
              <span className="sm:hidden">{shortLabel}</span>
              <span className="hidden sm:inline">{label}</span>
            </>
          ) : (
            label
          )}
        </span>
        <span className="shrink-0 size-[23px] min-[601px]:size-[27px] rounded-lg grid place-items-center bg-surface-2 text-zinc-400 [&>svg]:w-[14px] [&>svg]:h-[14px]">
          {icon}
        </span>
      </div>
      <div
        key={`v-${value}`}
        className="text-[20px] min-[601px]:text-[23px] font-bold text-zinc-100 tracking-[-0.75px] leading-none my-3 tabular-nums animate-in fade-in slide-in-from-bottom-1 duration-300"
      >
        {value}
      </div>
      <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 whitespace-nowrap">
        <span
          key={`d-${delta}`}
          className={`inline-flex items-center gap-0.5 text-[10.5px] font-semibold ${
            up ? "text-emerald-400" : "text-red-400"
          }`}
        >
          {delta}
        </span>
        <span className="min-w-0 truncate">vs. previous period</span>
        <div className="w-[34px] sm:w-[51px] h-[24px] ml-auto shrink-0 opacity-85 pointer-events-none">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={spark} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="date" hide />
              <YAxis hide domain={["dataMin", "dataMax"]} />
              <Area
                type="linear"
                dataKey="v"
                stroke={up ? "#76e0b4" : "#e69b8a"}
                strokeWidth={1.7}
                fill="none"
                dot={false}
                activeDot={{ r: 2.5, fill: color, strokeWidth: 0 }}
                isAnimationActive={false}
              />
              <Tooltip
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                content={({ active, payload, label: lbl }: any) => {
                  if (!active || !payload?.[0]) return null;
                  return (
                    <div
                      style={{
                        background: "#18181b",
                        border: "1px solid #3F3F46",
                        borderRadius: 8,
                        padding: "3px 8px",
                        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
                        pointerEvents: "none",
                      }}
                    >
                      <div
                        style={{ fontSize: 9, color: "#A1A1AA", fontWeight: 500, lineHeight: 1.4 }}
                      >
                        {lbl}
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 700, color, lineHeight: 1.4 }}>
                        {hoverFmt(payload[0].value)}
                      </div>
                    </div>
                  );
                }}
                cursor={{
                  stroke: color,
                  strokeWidth: 1,
                  strokeDasharray: "3 2",
                  strokeOpacity: 0.5,
                }}
                isAnimationActive={false}
                wrapperStyle={{ zIndex: 20 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </article>
  );
}
