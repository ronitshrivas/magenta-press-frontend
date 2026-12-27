"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import { coverUrl } from "@/lib/image-url";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Download, Wallet, ShoppingBag, BookOpen, Users, TrendingDown, TrendingUp } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import { CategoryDonutChart, SalesChart, VisitorsAreaChart, type TrendPoint } from "@/components/AdminCharts";
import { formatMoney } from "@/lib/commerce";
import type { AdminDashboardStats, Order } from "@/types";
import { api } from "@/lib/api";
import { BookLoader } from "@/components/BookLoader";

type TimeframeKey = "today" | "7d" | "30d" | "90d" | "12m";

const TIMEFRAMES: { key: TimeframeKey; label: string; days: number; buckets: number }[] = [
  { key: "today", label: "Today", days: 1, buckets: 8 },
  { key: "7d", label: "7 Days", days: 7, buckets: 7 },
  { key: "30d", label: "30 Days", days: 30, buckets: 10 },
  { key: "90d", label: "90 Days", days: 90, buckets: 12 },
  { key: "12m", label: "12 Months", days: 365, buckets: 12 },
];

const CATEGORY_COLORS = ["#9D174D", "#1D4ED8", "#0F766E", "#B45309", "#6D28D9", "#047857", "#BE185D", "#334155"];
type DailyVisits = { date: string; visits: number; uniqueVisitors: number };
type VisitorSummary = { totalVisits: number; uniqueVisitors: number; uniqueVisitorsToday: number };

function buildSeries(orders: Order[], timeframe: TimeframeKey, daily: DailyVisits[], offset = 0): TrendPoint[] {
  const tf = TIMEFRAMES.find(item => item.key === timeframe) || TIMEFRAMES[2];
  const now = Date.now() - offset * tf.days * 86400000;
  const start = now - tf.days * 86400000;
  const bucketMs = (now - start) / tf.buckets;
  const buckets: TrendPoint[] = Array.from({ length: tf.buckets }, (_, i) => {
    const bucketStart = new Date(start + i * bucketMs);
    const label = timeframe === "today"
      ? bucketStart.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
      : timeframe === "12m"
        ? bucketStart.toLocaleDateString("en-IN", { month: "short" })
        : bucketStart.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    return { label, revenueMinor: 0, orders: 0, visitors: 0, pageViews: 0 };
  });
  for (const order of orders) {
    const time = new Date(order.createdAt).getTime();
    if (Number.isNaN(time) || time < start || time > now) continue;
    const idx = Math.min(tf.buckets - 1, Math.floor((time - start) / bucketMs));
    buckets[idx].orders += 1;
    if (order.paymentStatus === "succeeded") buckets[idx].revenueMinor += order.totalMinor;
  }
  for (const point of daily) {
    const time = new Date(`${point.date}T00:00:00`).getTime();
    if (Number.isNaN(time) || (timeframe !== "today" && (time < start || time > now))) continue;
    const idx = timeframe === "today" ? tf.buckets - 1 : Math.min(tf.buckets - 1, Math.floor((time - start) / bucketMs));
    buckets[idx].visitors += point.uniqueVisitors;
    buckets[idx].pageViews += point.visits;
  }
  return buckets;
}

function delta(current: number, previous: number): string | null {
  if (previous <= 0) return null;
  const pct = ((current - previous) / previous) * 100;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

export default function AdminDashboard() {
  const { products, categories, enquiries, notify } = useStore();
  const { orders, loading } = useAdminOrders();
  const [timeframe, setTimeframe] = useState<TimeframeKey>("30d");
  const [barMetric, setBarMetric] = useState<"revenue" | "orders" | "visitors">("revenue");
  const [chartStyle, setChartStyle] = useState<"donut" | "pie">("donut");
  const [dailyVisits, setDailyVisits] = useState<DailyVisits[]>([]);
  const [visitorSummary, setVisitorSummary] = useState<VisitorSummary | null>(null);
  const [dashboardStats, setDashboardStats] = useState<AdminDashboardStats | null>(null);
  const [visitorsLoading, setVisitorsLoading] = useState(true);

  useEffect(() => {
    api.get<AdminDashboardStats>("admin/dashboard").then(setDashboardStats).catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    const days = TIMEFRAMES.find(item => item.key === timeframe)?.days ?? 30;
    setVisitorsLoading(true);
    Promise.all([api.get<DailyVisits[]>(`admin/visitors/daily?days=${days}`), api.get<VisitorSummary>(`admin/visitors/summary?days=${days}`)])
      .then(([daily, summary]) => { if (active) { setDailyVisits(daily); setVisitorSummary(summary); } })
      .catch(error => { if (active) notify(error instanceof Error ? error.message : "Visitor analytics could not be loaded", "error"); })
      .finally(() => { if (active) setVisitorsLoading(false); });
    return () => { active = false; };
  }, [timeframe, notify]);

  const tf = TIMEFRAMES.find(item => item.key === timeframe) || TIMEFRAMES[2];
  const series = useMemo(() => buildSeries(orders, timeframe, dailyVisits), [orders, timeframe, dailyVisits]);

  const previous = useMemo(() => buildSeries(orders, timeframe, [], 1), [orders, timeframe]);
  const now = Date.now();
  const periodMs = tf.days * 86400000;
  const periodOrders = useMemo(() => orders.filter(order => { const time = new Date(order.createdAt).getTime(); return time >= now - periodMs && time <= now; }), [orders, periodMs, now]);
  const prevOrders = useMemo(() => orders.filter(order => { const time = new Date(order.createdAt).getTime(); return time >= now - 2 * periodMs && time < now - periodMs; }), [orders, periodMs, now]);

  const paid = periodOrders.filter(order => order.paymentStatus === "succeeded");
  const prevPaid = prevOrders.filter(order => order.paymentStatus === "succeeded");
  const revenue = paid.reduce((sum, order) => sum + order.totalMinor, 0);
  const prevRevenue = prevPaid.reduce((sum, order) => sum + order.totalMinor, 0);
  const revenueDelta = delta(revenue, prevRevenue);
  const ordersDelta = delta(periodOrders.length, prevOrders.length);
  const avgOrderValue = paid.length > 0 ? Math.round(revenue / paid.length) : 0;
  const awaitingFulfilment = orders.filter(order => ["confirmed", "processing"].includes(order.status)).length;

  const productCategory = useMemo(() => new Map(products.map(product => [product.id, product.category])), [products]);
  const categoryData = useMemo(() => {
    const revenueByCategory = new Map<string, number>();
    for (const order of orders) {
      if (order.paymentStatus !== "succeeded") continue;
      for (const item of order.items) {
        const category = productCategory.get(item.bookId) || "uncategorised";
        revenueByCategory.set(category, (revenueByCategory.get(category) || 0) + item.priceMinor * item.quantity);
      }
    }
    const hasSales = [...revenueByCategory.values()].some(value => value > 0);
    const slices = categories.map((category, index) => ({
      id: category.id,
      label: category.name,
      value: hasSales ? revenueByCategory.get(category.slug) || 0 : products.filter(product => product.category === category.slug).length,
      secondaryLabel: `${products.filter(product => product.category === category.slug).length} titles`,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    })).filter(slice => slice.value > 0);
    return { slices, hasSales };
  }, [orders, categories, products, productCategory]);
  const categorySlices = categoryData.slices;
  const salesAreRevenue = categoryData.hasSales;
  const categoryTotal = categorySlices.reduce((sum, slice) => sum + slice.value, 0);

  const statusBreakdown = [
    { label: "Delivered", count: orders.filter(order => order.status === "delivered").length, color: "#16A34A" },
    { label: "Shipped", count: orders.filter(order => order.status === "shipped").length, color: "#4F46E5" },
    { label: "Ready for dispatch", count: orders.filter(order => order.status === "ready_for_dispatch").length, color: "#0284C7" },
    { label: "Awaiting adjustment", count: orders.filter(order => order.status === "awaiting_adjustment_payment").length, color: "#EA580C" },
    { label: "Processing", count: orders.filter(order => order.status === "processing").length, color: "#2563EB" },
    { label: "Confirmed", count: orders.filter(order => order.status === "confirmed").length, color: "#0F766E" },
    { label: "Payment pending", count: orders.filter(order => order.status === "payment_pending").length, color: "#D97706" },
    { label: "Cancelled", count: orders.filter(order => order.status === "cancelled").length, color: "#DC2626" },
  ];
  const orderSampleTotal = Math.max(orders.length, 1);
  const openEnquiries = dashboardStats?.openEnquiries ?? enquiries.filter(item => item.status === "new").length;
  const outOfStock = products.filter(product => product.trackInventory && (product.stock ?? 0) <= 0).length;

  const sales = new Map<string, { title: string; image: string; units: number; language: string }>();
  for (const order of paid) {
    for (const item of order.items) {
      const entry = sales.get(item.bookId) ?? {
        title: item.title, image: coverUrl({ ...item, id: item.bookId }), units: 0, language: item.language
      };
      entry.units += item.quantity;
      sales.set(item.bookId, entry);
    }
  }
  const bestsellers = [...sales].sort(([,a], [,b]) => b.units - a.units).slice(0,5);

  const handleExport = () => {
    const rows = [["Period", "Revenue (INR)", "Orders"], ...series.map(point => [point.label, (point.revenueMinor / 100).toFixed(0), String(point.orders)])];
    const csv = rows.map(row => row.map(cell => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `magentapress-overview-${timeframe}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const totalVisitors = visitorSummary?.uniqueVisitors ?? 0;
  const totalPageViews = visitorSummary?.totalVisits ?? 0;

  const kpis: { label: string; value: ReactNode; delta?: string | null; icon: typeof Wallet; sub: ReactNode }[] = [
    {
      label: "Total revenue", icon: Wallet,
      value: loading ? <BookLoader size="sm" label="Loading revenue" /> : formatMoney(revenue),
      delta: revenueDelta,
      sub: `Avg. order value ${formatMoney(avgOrderValue)}`,
    },
    {
      label: "Orders", icon: ShoppingBag,
      value: loading ? <BookLoader size="sm" label="Loading orders" /> : String(periodOrders.length),
      delta: ordersDelta,
      sub: <Link href="/admin/orders" className="font-medium text-rose-800 hover:underline dark:text-rose-400">{awaitingFulfilment} awaiting fulfilment</Link>,
    },
    {
      label: "Books sold", icon: BookOpen,
      value: loading ? <BookLoader size="sm" label="Loading sales" /> : [...sales.values()].reduce((count,b) => count + b.units,0),
      sub: sales.size + (sales.size === 1 ? " distinct title" : " distinct titles"),
    },
    {
      label: "Visitors", icon: Users,
      value: visitorsLoading ? <BookLoader size="sm" label="Loading visitor count" /> : totalVisitors.toLocaleString("en-IN"),
      sub: visitorsLoading ? <span className="inline-flex items-center gap-2"><BookLoader size="sm" label="Loading page views" />Loading visitor activity…</span> : `${totalPageViews.toLocaleString("en-IN")} page views · ${visitorSummary?.uniqueVisitorsToday.toLocaleString("en-IN") ?? "—"} unique today`,
    },
  ];

  return (
    <div className="overview">
      {/* Workspace header & timeframe toolbar */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 className="a-title mt-1 text-2xl">Store overview</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select className="overview-range" aria-label="Date range" value={timeframe} onChange={event => setTimeframe(event.target.value as TimeframeKey)}>
            {TIMEFRAMES.map(item => <option key={item.key} value={item.key}>{item.key === "today" ? item.label : "Last " + item.label.toLowerCase()}</option>)}
          </select>
          <button onClick={handleExport} className="a-btn a-btn-rose">
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI strip */}
      <section className="overview-stats">
        {kpis.map((kpi,index) => (
          <div key={kpi.label} className="a-card p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="metric-title"><kpi.icon size={17} />{kpi.label}</span>
              {kpi.delta && (
                <span className={`inline-flex items-center gap-0.5 font-mono text-xs font-medium ${kpi.delta.startsWith("+") ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                  {kpi.delta.startsWith("+") ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {kpi.delta}
                </span>
              )}
            </div>
            <div className="stat-value">{kpi.value}</div>
            {index !== 2 && <Sparkline values={series.map(point => index === 0 ? point.revenueMinor : index === 1 ? point.orders : point.visitors)} />}
            <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{kpi.sub}</div>
          </div>
        ))}
      </section>

      {/* Primary charts row: bar chart + category donut/pie */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="a-card flex flex-col p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Sales performance</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{timeframe === "today" ? "Today" : "Last " + tf.label.toLowerCase()}</p>
            </div>
            <div className="inline-flex items-center rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
              {([{ id: "revenue", label: "Revenue (₹)" }, { id: "orders", label: "Orders" }, { id: "visitors", label: "Visitors" }] as const).map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setBarMetric(tab.id)}
                  className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${barMetric === tab.id ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-1 items-center">
            <SalesChart data={series} previous={previous} metric={barMetric} />
          </div>
        </div>

        <div className="a-card top-books lg:col-span-5">
          <div className="flex items-center justify-between gap-3"><h3>Top-selling books</h3><Link href="/admin/products">View all <ArrowRight size={14} /></Link></div>
          {bestsellers.map(([id, book]) => <div key={id} className="book-sale">
            <Image src={book.image} width={35} height={52} alt="" />
            <div><strong>{book.title}</strong><small>{book.language}</small></div>
            <b>{book.units} sold</b>
          </div>)}
          {!bestsellers.length && <p className="py-12 text-center text-slate-500">{loading ? "Loading sales..." : "No paid orders in this period."}</p>}
        </div>
      </section>
      {/* Bottom row: recent orders + catalogue & enquiries */}
      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="a-card overflow-hidden lg:col-span-8">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Recent orders</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Latest orders</p>
            </div>
            <Link href="/admin/orders" className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-slate-700 hover:text-rose-800 dark:text-slate-200 dark:hover:text-rose-400">
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr><th className="px-4">Order</th><th>Customer</th><th>Payment</th><th>Fulfilment</th><th className="px-4 text-right">Total</th></tr>
              </thead>
              <tbody>
                {orders.slice(0, 6).map(order => (
                  <tr key={order.id}>
                    <td className="px-4">
                      <div className="font-mono font-medium text-slate-900 dark:text-slate-100">{order.id}</div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{new Date(order.createdAt).toLocaleDateString("en-IN")}</div>
                    </td>
                    <td>
                      <div className="max-w-44 truncate font-medium text-slate-900 dark:text-slate-100">{order.email}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{order.address.city} · {order.items.reduce((sum, item) => sum + item.quantity, 0)} items</div>
                    </td>
                    <td className="capitalize">{order.paymentStatus}</td>
                    <td className="capitalize">{order.status.replaceAll("_", " ")}</td>
                    <td className="px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">{formatMoney(order.totalMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!orders.length && <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">No orders recorded yet.</p>}
          </div>
        </div>

        <div className="a-card lg:col-span-4">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Needs attention</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Storefront health at a glance</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <Link href="/admin/inventory" className="flex items-center justify-between px-5 py-3.5 text-xs">
              <span>Out of stock</span><strong>{outOfStock}</strong>
            </Link>
            <Link href="/admin/categories" className="flex items-center justify-between px-5 py-3.5 text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <span className="font-medium text-slate-700 dark:text-slate-300">Active categories</span>
              <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{categories.length}</strong>
            </Link>
            <Link href="/admin/products" className="flex items-center justify-between px-5 py-3.5 text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <span className="font-medium text-slate-700 dark:text-slate-300">Unavailable products</span>
              <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{products.filter(product => product.availability !== "available").length}</strong>
            </Link>
            <div className="flex items-center justify-between px-5 py-3.5 text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">Open enquiries</span>
              <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{openEnquiries}</strong>
            </div>
          </div>
          <div className="px-5 pb-5 pt-4">
            <div className="a-note">Revenue includes only orders with a server-confirmed payment status.</div>
          </div>
        </div>
      </section>
      {/* Secondary row: order intake curve + fulfilment pipeline */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="a-card p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Visitor Traffic & Page Views</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Recorded visits and unique visitors across {tf.label.toLowerCase()}</p>
            </div>
            <Link href="/admin/visitors" className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-rose-800 dark:text-slate-300 dark:hover:text-rose-400">Visitor details <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </div>
          <VisitorsAreaChart data={series} />
        </div>

        <div className="a-card flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Order Fulfilment Pipeline</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Status distribution across the authorized ledger</p>
              </div>
              <Link href="/admin/orders" className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
                <span>Queue</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mb-5 flex h-3 w-full overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
              {statusBreakdown.map(item => {
                const pct = (item.count / orderSampleTotal) * 100;
                if (pct === 0) return null;
                return <div key={item.label} style={{ width: `${pct}%`, backgroundColor: item.color }} title={`${item.label}: ${item.count}`} />;
              })}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {statusBreakdown.map(item => (
                <div key={item.label} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: item.color }} />
                    <span className="font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">{((item.count / orderSampleTotal) * 100).toFixed(0)}%</span>
                    <span className="w-8 text-right font-semibold text-slate-900 dark:text-slate-100">{item.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>Server-verified payments only</span>
            <span className="font-mono font-medium tabular-nums text-slate-800 dark:text-slate-200">
              {orders.filter(order => order.paymentStatus === "succeeded").length}/{orders.length} settled
            </span>
          </div>
        </div>
      </section>

      <section className="grid gap-5">
        <div className="a-card flex flex-col p-5 ">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Sales by Category</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{salesAreRevenue ? "Verified revenue distribution" : "Catalogue distribution until first sale"}</p>
            </div>
            <div className="inline-flex items-center rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
              {(["donut", "pie"] as const).map(style => (
                <button
                  key={style}
                  onClick={() => setChartStyle(style)}
                  className={`rounded px-2 py-1 text-xs font-medium capitalize transition-colors ${chartStyle === style ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100" : "text-slate-600 dark:text-slate-400"}`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-1 items-center">
            {categorySlices.length ? (
              <CategoryDonutChart
                slices={categorySlices}
                centerLabel="Catalog Total"
                centerValue={salesAreRevenue ? formatMoney(categoryTotal) : String(categoryTotal)}
                formatValue={salesAreRevenue ? formatMoney : value => String(value)}
                mode={chartStyle}
              />
            ) : (
              <p className="w-full py-10 text-center text-xs text-slate-500 dark:text-slate-400">No category data available yet.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const peak = Math.max(...values);
  if (!peak) return null;
  const points = values.map((value,i) => [i * 100 / (values.length - 1), 37 - value * 33 / peak].join(",")).join(" ");
  return <svg className="stat-spark" viewBox="0 0 100 40" aria-hidden="true">
    <polygon points={"0,40 " + points + " 100,40"} fill="currentColor" opacity=".09" />
    <polyline points={points} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none" />
  </svg>;
}
