"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/commerce";

export interface TrendPoint {
  label: string;
  revenueMinor: number;
  orders: number;
  visitors: number;
  pageViews: number;
}

const formatCompact = (value: number) =>
  new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(value);

const formatCount = (value: number) => new Intl.NumberFormat("en-IN").format(value);

export function SalesChart({ data, previous, metric }: { data: TrendPoint[]; previous: TrendPoint[]; metric: "revenue" | "orders" | "visitors" }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 680;
  const height = 250;
  const pad = { top: 18, right: 16, bottom: 32, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const values = data.map(point => (metric === "revenue" ? point.revenueMinor / 100 : metric === "orders" ? point.orders : point.visitors));
  const comparison = metric === "visitors" ? [] : previous.map(point => metric === "revenue" ? point.revenueMinor / 100 : point.orders);
  const maxVal = Math.max(...values, ...comparison, 10) * 1.15;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(t => Math.round(maxVal * t));
  const stepX = plotW / Math.max(data.length, 1);
  const plot = (samples: number[]) => samples.map((v,i) => [pad.left + (i + .5) * stepX, pad.top + plotH * (1 - v / maxVal)].join(",")).join(" ");
  const points = plot(values);
  const barColor = metric === "revenue" ? "#9D174D" : metric === "orders" ? "#1D4ED8" : "#0F766E";
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <div className="sales-key"><span>Selected period</span>{comparison.length > 0 && <span>Previous period</span>}</div>
      <svg className="sales-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={metric + " by date"}>
        {yTicks.map((tick, i) => {
          const y = pad.top + plotH - (tick / maxVal) * plotH;
          return (
            <g key={i}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth={1} strokeDasharray={i === 0 ? undefined : "3 3"} />
              <text x={pad.left - 10} y={y + 4} textAnchor="end" className="fill-slate-500 font-mono text-[10px] tabular-nums dark:fill-slate-400">
                {metric === "revenue" ? `₹${formatCompact(tick)}` : formatCompact(tick)}
              </text>
            </g>
          );
        })}

        <polygon points={[pad.left + stepX / 2 + "," + (pad.top + plotH), points, width - pad.right - stepX / 2 + "," + (pad.top + plotH)].join(" ")} fill={barColor} opacity=".08" />
        {comparison.length > 0 && <polyline points={plot(comparison)} stroke="#bcaaa2" strokeDasharray="6 5" strokeWidth={2.5} fill="none" />}
        <polyline points={points} stroke={barColor} strokeWidth={3} fill="none" strokeLinejoin="round" />
        {data.map((point, idx) => {
          const val = metric === "revenue" ? point.revenueMinor / 100 : metric === "orders" ? point.orders : point.visitors;
          const barH = val / maxVal * plotH;
          const x = pad.left + idx * stepX + stepX / 2;
          const y = pad.top + plotH - barH;
          const isHovered = hoveredIdx === idx;
          return (
            <g tabIndex={0} onFocus={() => setHoveredIdx(idx)} onBlur={() => setHoveredIdx(null)} key={point.label} onMouseEnter={() => setHoveredIdx(idx)} onMouseLeave={() => setHoveredIdx(null)} className="cursor-pointer">
              <rect x={pad.left + idx * stepX} y={pad.top} width={stepX} height={plotH + 24} fill="transparent" />
              {isHovered && <rect x={pad.left + idx * stepX + 2} y={pad.top} width={stepX - 4} height={plotH} className="fill-slate-100/80 dark:fill-slate-800/40" rx={3} />}
              <circle cx={x} cy={y} r={isHovered ? 6 : 3.5} fill={barColor} />
              <text x={pad.left + idx * stepX + stepX / 2} y={height - 8} textAnchor="middle" className={`sales-date font-mono text-[10px] ${isHovered ? "fill-slate-900 font-semibold dark:fill-slate-100" : "fill-slate-500 dark:fill-slate-400"}`}>
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex min-h-[28px] flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
        {activePoint ? (
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
            <span className="font-semibold text-slate-900 dark:text-slate-100">{activePoint.label}</span>
            <span>Revenue: <strong className="text-slate-900 dark:text-slate-100">{formatMoney(activePoint.revenueMinor)}</strong></span>
            <span>Orders: <strong className="text-slate-900 dark:text-slate-100">{formatCount(activePoint.orders)}</strong></span>
            <span>Visitors: <strong className="text-slate-900 dark:text-slate-100">{formatCount(activePoint.visitors)}</strong></span>
          </div>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">Hover over a date to see revenue, orders and visitors.</span>
        )}
      </div>
    </div>
  );
}

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  secondaryLabel?: string;
  color: string;
}

export function CategoryDonutChart({ slices, centerLabel, centerValue, formatValue = formatMoney, mode = "donut" }: {
  slices: DonutSlice[];
  centerLabel: string;
  centerValue: string;
  formatValue?: (value: number) => string;
  mode?: "donut" | "pie";
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const total = slices.reduce((acc, slice) => acc + slice.value, 0) || 1;

  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 84;
  const innerR = mode === "donut" ? 54 : 0;

  let cumulativeAngle = -Math.PI / 2;
  const paths = slices.map(slice => {
    const angle = (slice.value / total) * Math.PI * 2;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + angle;
    cumulativeAngle = endAngle;
    const rOut = activeId === slice.id ? outerR + 5 : outerR;
    const x1 = cx + rOut * Math.cos(startAngle);
    const y1 = cy + rOut * Math.sin(startAngle);
    const x2 = cx + rOut * Math.cos(endAngle);
    const y2 = cy + rOut * Math.sin(endAngle);
    const largeArc = angle > Math.PI ? 1 : 0;
    let d = "";
    if (innerR === 0) {
      d = `M ${cx} ${cy} L ${x1} ${y1} A ${rOut} ${rOut} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    } else {
      const ix1 = cx + innerR * Math.cos(endAngle);
      const iy1 = cy + innerR * Math.sin(endAngle);
      const ix2 = cx + innerR * Math.cos(startAngle);
      const iy2 = cy + innerR * Math.sin(startAngle);
      d = `M ${x1} ${y1} A ${rOut} ${rOut} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;
    }
    return { slice, d, pct: ((slice.value / total) * 100).toFixed(1) };
  });

  const activeSlice = slices.find(slice => slice.id === activeId);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-[196px] w-[196px] shrink-0">
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full overflow-visible" role="img" aria-label="Category distribution chart">
          {paths.map(({ slice, d }) => (
            <path
              key={slice.id}
              d={d}
              fill={slice.color}
              opacity={activeId !== null && activeId !== slice.id ? 0.35 : 0.94}
              stroke="white"
              className="cursor-pointer transition-opacity duration-150 dark:stroke-slate-900"
              strokeWidth={2}
              onMouseEnter={() => setActiveId(slice.id)}
              onMouseLeave={() => setActiveId(null)}
            />
          ))}
        </svg>
        {mode === "donut" && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="max-w-[100px] truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{activeSlice ? activeSlice.label : centerLabel}</span>
            <span className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">{activeSlice ? formatValue(activeSlice.value) : centerValue}</span>
            {activeSlice && <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">{((activeSlice.value / total) * 100).toFixed(1)}%</span>}
          </div>
        )}
      </div>

      <div className="w-full flex-1 divide-y divide-slate-100 dark:divide-slate-800">
        {paths.map(({ slice, pct }) => (
          <div
            key={slice.id}
            onMouseEnter={() => setActiveId(slice.id)}
            onMouseLeave={() => setActiveId(null)}
            className={`flex cursor-pointer items-center justify-between gap-3 rounded px-2 py-2 transition-colors ${activeId === slice.id ? "bg-slate-50 dark:bg-slate-800/60" : ""}`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: slice.color }} />
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">{slice.label}</div>
                {slice.secondaryLabel && <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">{slice.secondaryLabel}</div>}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3 font-mono text-xs tabular-nums">
              <span className="w-11 text-right text-slate-500 dark:text-slate-400">{pct}%</span>
              <span className="w-20 text-right font-medium text-slate-900 dark:text-slate-100">{formatValue(slice.value)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function VisitorsAreaChart({ data }: { data: TrendPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 680;
  const height = 220;
  const pad = { top: 16, right: 16, bottom: 30, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(...data.map(point => point.pageViews), 100) * 1.12;
  const yTicks = [0, 0.33, 0.66, 1].map(t => Math.round(maxVal * t));
  const getX = (i: number) => (data.length <= 1 ? pad.left + plotW / 2 : pad.left + (i / (data.length - 1)) * plotW);
  const getY = (val: number) => pad.top + plotH - (val / maxVal) * plotH;
  const buildLinePath = (vals: number[]) => vals.map((v, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(v)}`).join(" ");
  const buildAreaPath = (vals: number[]) => {
    if (!vals.length) return "";
    return `${buildLinePath(vals)} L ${getX(vals.length - 1)} ${pad.top + plotH} L ${getX(0)} ${pad.top + plotH} Z`;
  };

  const pageViewVals = data.map(point => point.pageViews);
  const visitorVals = data.map(point => point.visitors);
  const active = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full select-none overflow-visible" role="img" aria-label="Visitor traffic area chart">
        <defs>
          <linearGradient id="pvGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id="uvGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9D174D" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#9D174D" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, i) => {
          const y = getY(tick);
          return (
            <g key={i}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeDasharray={i === 0 ? undefined : "3 3"} />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" className="fill-slate-500 font-mono text-[10px] tabular-nums dark:fill-slate-400">{formatCompact(tick)}</text>
            </g>
          );
        })}

        <path d={buildAreaPath(pageViewVals)} fill="url(#pvGrad)" />
        <path d={buildLinePath(pageViewVals)} fill="none" stroke="#1D4ED8" strokeWidth={2} />
        <path d={buildAreaPath(visitorVals)} fill="url(#uvGrad)" />
        <path d={buildLinePath(visitorVals)} fill="none" stroke="#9D174D" strokeWidth={2.2} />

        {data.map((point, i) => {
          const x = getX(i);
          const isHovered = hoveredIdx === i;
          return (
            <g key={point.label}>
              {isHovered && <line x1={x} y1={pad.top} x2={x} y2={pad.top + plotH} stroke="#64748B" strokeWidth={1} strokeDasharray="3 3" />}
              <circle cx={x} cy={getY(point.pageViews)} r={isHovered ? 4.5 : 2.5} fill="#1D4ED8" />
              <circle cx={x} cy={getY(point.visitors)} r={isHovered ? 4.5 : 2.5} fill="#9D174D" />
              <text x={x} y={height - 6} textAnchor="middle" className={`font-mono text-[10px] ${isHovered ? "fill-slate-900 font-semibold dark:fill-slate-100" : "fill-slate-500 dark:fill-slate-400"}`}>{point.label}</text>
              <rect
                x={x - plotW / Math.max(data.length * 2, 2)}
                y={pad.top}
                width={plotW / Math.max(data.length, 1)}
                height={plotH + 24}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2 text-xs dark:border-slate-800">
        <div className="flex items-center gap-4 text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1D4ED8]" />
            Page Views
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#9D174D]" />
            Unique Visitors
          </span>
        </div>
        {active ? (
          <div className="flex items-center gap-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
            <span className="font-semibold">{active.label}</span>
            <span>Views: {formatCount(active.pageViews)}</span>
            <span>Unique: {formatCount(active.visitors)}</span>
          </div>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">Hover points for the session breakdown</span>
        )}
      </div>
    </div>
  );
}
