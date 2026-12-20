"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { VisitorsAreaChart, type TrendPoint } from "@/components/AdminCharts";
import { BookLoader } from "@/components/BookLoader";
import { api } from "@/lib/api";

type DailyVisit = { date: string; visits: number; uniqueVisitors: number };
type Summary = { rangeDays: number; totalVisits: number; uniqueVisitors: number; visitsToday: number; uniqueVisitorsToday: number };
type TopPage = { path: string; visits: number };
type TopReferrer = { referrer: string; visits: number };
const ranges = [{ days: 7, label: "7 days" }, { days: 30, label: "30 days" }, { days: 90, label: "90 days" }, { days: 365, label: "12 months" }];
const count = (value: number) => value.toLocaleString("en-IN");

export default function AdminVisitors() {
  const { notify } = useStore();
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [daily, setDaily] = useState<DailyVisit[]>([]);
  const [pages, setPages] = useState<TopPage[]>([]);
  const [referrers, setReferrers] = useState<TopReferrer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.get<Summary>(`admin/visitors/summary?days=${days}`),
      api.get<DailyVisit[]>(`admin/visitors/daily?days=${days}`),
      api.get<TopPage[]>(`admin/visitors/top-pages?days=${days}&limit=10`),
      api.get<TopReferrer[]>(`admin/visitors/top-referrers?days=${days}&limit=10`),
    ]).then(([nextSummary, nextDaily, nextPages, nextReferrers]) => {
      if (!active) return;
      setSummary(nextSummary); setDaily(nextDaily); setPages(nextPages); setReferrers(nextReferrers);
    }).catch(error => {
      if (active) notify(error instanceof Error ? error.message : "Visitor analytics could not be loaded", "error");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [days, notify]);

  const chartData = useMemo<TrendPoint[]>(() => daily.map(point => ({
    label: new Date(`${point.date}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    visitors: point.uniqueVisitors, pageViews: point.visits, revenueMinor: 0, orders: 0,
  })), [daily]);

  const kpis = [
    { label: `Unique visitors · ${days} days`, value: summary?.uniqueVisitors },
    { label: `Page views · ${days} days`, value: summary?.totalVisits },
    { label: "Unique visitors today", value: summary?.uniqueVisitorsToday },
    { label: "Page views today", value: summary?.visitsToday },
  ];

  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="a-eyebrow">Storefront analytics</p><h2 className="a-title mt-1 text-2xl">Visitors</h2><p className="mt-2 text-[13px] text-slate-500 dark:text-slate-400">Aggregate traffic, popular pages, and referring sources.</p></div>
      <div className="inline-flex w-fit items-center rounded-md border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900" aria-label="Visitor date range">
        {ranges.map(range => <button key={range.days} onClick={() => setDays(range.days)} className={`rounded px-3 py-1.5 text-xs font-medium ${days === range.days ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-600 dark:text-slate-400"}`}>{range.label}</button>)}
      </div>
    </div>

    <section className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800 sm:grid-cols-2 xl:grid-cols-4">
      {kpis.map(item => <div key={item.label} className="bg-white p-5 dark:bg-slate-900"><div className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</div><div className="mt-2 flex min-h-8 items-center font-display font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">{loading ? <BookLoader size="sm" label={`Loading ${item.label.toLowerCase()}`} /> : count(item.value ?? 0)}</div></div>)}
    </section>

    <section className="a-card p-5">
      <div className="mb-4"><h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Traffic over time</h3><p className="text-xs text-slate-500 dark:text-slate-400">Daily recorded page views and unique visitors</p></div>
      {chartData.length ? <VisitorsAreaChart data={chartData} /> : loading ? <div className="flex items-center justify-center gap-3 py-12 text-xs text-slate-500"><BookLoader size="sm" label="Loading visitor activity" />Loading visitor activity…</div> : <p className="py-12 text-center text-xs text-slate-500">No visitor activity recorded for this range.</p>}
    </section>

    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <RankingTable title="Top pages" description="Most viewed storefront paths" empty="No page views recorded." rows={pages.map(row => [row.path || "/", row.visits] as [string, number])} />
      <RankingTable title="Top referrers" description="Sources that sent visitors to the store" empty="No referring sources recorded." rows={referrers.map(row => [row.referrer, row.visits] as [string, number])} />
    </section>
    <p className="text-xs text-slate-500 dark:text-slate-400">Visitor reporting is aggregated. The backend stores a rotating hash for daily unique counts and does not provide identifiable visitor profiles or visitor management actions.</p>
  </div>;
}

function RankingTable({ title, description, empty, rows }: { title: string; description: string; empty: string; rows: [string, number][] }) {
  return <div className="a-card overflow-hidden">
    <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800"><h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3><p className="text-xs text-slate-500 dark:text-slate-400">{description}</p></div>
    <div className="divide-y divide-slate-100 dark:divide-slate-800">{rows.map(([name, visits]) => <div key={name} className="flex items-center justify-between gap-4 px-5 py-3 text-xs"><span className="min-w-0 break-all font-medium text-slate-700 dark:text-slate-300">{name}</span><span className="shrink-0 font-mono tabular-nums text-slate-900 dark:text-slate-100">{count(visits)}</span></div>)}{!rows.length && <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">{empty}</p>}</div>
  </div>;
}
