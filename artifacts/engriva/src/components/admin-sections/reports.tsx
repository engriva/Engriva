import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { BarChart2, IndianRupee, ShoppingBag, Users, RefreshCw } from "lucide-react";

interface ReportData {
  period: string; from: string; to: string;
  totalOrders: number; totalRevenue: number; newUsers: number;
  ordersByStatus: Record<string, number>;
  chart: { date: string; orders: number; revenue: number }[];
}

const PERIODS = [
  { key: "daily", label: "Today" },
  { key: "weekly", label: "This Week" },
  { key: "monthly", label: "This Month" },
  { key: "annual", label: "This Year" },
  { key: "custom", label: "Custom" },
];

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  accepted: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  completed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  declined: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  cancelled: "bg-gray-100 text-gray-800 dark:bg-gray-800/60 dark:text-gray-400",
};

export default function ReportsSection({ token }: { token: string }) {
  const [period, setPeriod] = useState("monthly");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const headers = { Authorization: `Bearer ${token}` };

  const fetchReport = async () => {
    setLoading(true);
    let url = `/api/admin/reports?period=${period}`;
    if (period === "custom" && from && to) url += `&from=${from}&to=${to}`;
    const res = await fetch(url, { headers });
    if (res.ok) setData(await res.json() as ReportData);
    setLoading(false);
  };

  useEffect(() => { if (period !== "custom") void fetchReport(); }, [period]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><h2 className="text-xl font-bold">Reports & Analytics</h2><p className="text-sm text-muted-foreground">{data ? `${data.from} to ${data.to}` : "Select a period"}</p></div>
        <button onClick={() => void fetchReport()} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"><RefreshCw className="w-4 h-4" /> Refresh</button>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {PERIODS.map(p => (
          <button key={p.key} onClick={() => setPeriod(p.key)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === p.key ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/80"}`}>{p.label}</button>
        ))}
      </div>

      {period === "custom" && (
        <div className="flex items-end gap-3 flex-wrap p-4 bg-secondary/30 rounded-xl border border-border">
          <div><label className="text-xs font-medium block mb-1">From</label><Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="w-40" /></div>
          <div><label className="text-xs font-medium block mb-1">To</label><Input type="date" value={to} onChange={e => setTo(e.target.value)} className="w-40" /></div>
          <Button onClick={() => void fetchReport()} disabled={!from || !to}>Generate Report</Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4"><div className="grid grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div><Skeleton className="h-64" /></div>
      ) : !data ? null : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <Card><CardContent className="pt-5">
              <div className="flex items-start justify-between">
                <div><p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Total Revenue</p><p className="text-2xl font-bold mt-1 text-green-600">₹{data.totalRevenue.toLocaleString("en-IN")}</p></div>
                <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600"><IndianRupee className="w-5 h-5" /></div>
              </div>
            </CardContent></Card>
            <Card><CardContent className="pt-5">
              <div className="flex items-start justify-between">
                <div><p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Total Orders</p><p className="text-2xl font-bold mt-1">{data.totalOrders}</p></div>
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><ShoppingBag className="w-5 h-5" /></div>
              </div>
            </CardContent></Card>
            <Card className="col-span-2 lg:col-span-1"><CardContent className="pt-5">
              <div className="flex items-start justify-between">
                <div><p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">New Users</p><p className="text-2xl font-bold mt-1">{data.newUsers}</p></div>
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600"><Users className="w-5 h-5" /></div>
              </div>
            </CardContent></Card>
          </div>

          {Object.keys(data.ordersByStatus).length > 0 && (
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm">Orders by Status</CardTitle></CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(data.ordersByStatus).map(([status, count]) => (
                    <div key={status} className={`flex items-center gap-2 px-3 py-2 rounded-lg ${STATUS_COLORS[status] ?? "bg-secondary"}`}>
                      <span className="text-xs font-medium capitalize">{status}</span>
                      <span className="text-sm font-bold">{count}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {data.chart.length > 0 && (
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm flex items-center gap-2"><BarChart2 className="w-4 h-4 text-primary" />Revenue & Orders Over Time</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={data.chart} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v: string) => v.slice(5)} />
                    <YAxis yAxisId="left" tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(value: number, name: string) => [name === "revenue" ? `₹${value.toLocaleString("en-IN")}` : value, name === "revenue" ? "Revenue" : "Orders"]} labelFormatter={(label: string) => new Date(label).toLocaleDateString("en-IN")} contentStyle={{ borderRadius: "0.5rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", color: "hsl(var(--foreground))" }} />
                    <Bar yAxisId="right" dataKey="orders" fill="hsl(14,74%,53%)" radius={[4,4,0,0]} opacity={0.7} name="orders" />
                    <Bar yAxisId="left" dataKey="revenue" fill="hsl(142,71%,45%)" radius={[4,4,0,0]} name="revenue" />
                  </BarChart>
                </ResponsiveContainer>
                <div className="flex items-center gap-4 mt-3 justify-center">
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-primary/70" /><span className="text-xs text-muted-foreground">Orders</span></div>
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-green-500" /><span className="text-xs text-muted-foreground">Revenue</span></div>
                </div>
              </CardContent>
            </Card>
          )}

          {data.chart.length === 0 && (
            <Card><CardContent className="py-16 text-center text-muted-foreground"><BarChart2 className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No data for this period</p></CardContent></Card>
          )}
        </>
      )}
    </div>
  );
}
