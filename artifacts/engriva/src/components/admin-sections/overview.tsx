import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Package, ShoppingBag, IndianRupee, Clock, MessageSquare, TrendingUp, RefreshCw } from "lucide-react";

interface DashboardStats {
  totalUsers: number; blockedUsers: number; newUsersToday: number;
  totalProducts: number; totalOrders: number; pendingOrders: number;
  todayOrders: number; totalRevenue: number; pendingSupport: number;
  recentOrders: { id: number; orderNumber: string; customerName: string; status: string; totalAmount: string; createdAt: string }[];
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  accepted: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  completed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  declined: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  cancelled: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function OverviewSection({ token }: { token: string }) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/admin/dashboard", { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) { setStats(await res.json() as DashboardStats); setLastUpdated(new Date()); }
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { void fetchStats(); const t = setInterval(() => void fetchStats(), 30000); return () => clearInterval(t); }, []);

  const cards = [
    { label: "Total Users", value: stats?.totalUsers ?? 0, icon: <Users className="w-5 h-5" />, sub: `+${stats?.newUsersToday ?? 0} today`, color: "text-blue-500" },
    { label: "Products", value: stats?.totalProducts ?? 0, icon: <Package className="w-5 h-5" />, sub: "In store", color: "text-purple-500" },
    { label: "Total Orders", value: stats?.totalOrders ?? 0, icon: <ShoppingBag className="w-5 h-5" />, sub: `${stats?.pendingOrders ?? 0} pending`, color: "text-orange-500" },
    { label: "Revenue", value: `₹${(stats?.totalRevenue ?? 0).toLocaleString("en-IN")}`, icon: <IndianRupee className="w-5 h-5" />, sub: "Completed orders", color: "text-green-500" },
    { label: "Today Orders", value: stats?.todayOrders ?? 0, icon: <TrendingUp className="w-5 h-5" />, sub: "Orders today", color: "text-primary" },
    { label: "Support Queue", value: stats?.pendingSupport ?? 0, icon: <MessageSquare className="w-5 h-5" />, sub: "Pending queries", color: "text-rose-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Dashboard Overview</h2>
          <p className="text-sm text-muted-foreground">Updated: {lastUpdated.toLocaleTimeString()} · Auto-refreshes every 30s</p>
        </div>
        <button onClick={() => void fetchStats()} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Card key={c.label} className="border border-border">
            <CardContent className="pt-5 pb-4">
              {loading ? <Skeleton className="h-16" /> : (
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{c.label}</p>
                    <p className="text-2xl font-bold mt-1">{c.value}</p>
                    <p className="text-xs text-muted-foreground mt-1">{c.sub}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center ${c.color}`}>{c.icon}</div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12" />)}</div> :
            !stats?.recentOrders?.length ? <p className="text-sm text-muted-foreground py-6 text-center">No orders yet</p> :
            <div className="space-y-2">
              {stats.recentOrders.map(o => (
                <div key={o.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-secondary/20 hover:bg-secondary/40 transition-colors">
                  <div>
                    <p className="font-medium text-sm">{o.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">{o.customerName}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[o.status] ?? "bg-gray-100 text-gray-800"}`}>{o.status}</span>
                    <p className="text-sm font-semibold">₹{parseFloat(o.totalAmount).toLocaleString("en-IN")}</p>
                  </div>
                </div>
              ))}
            </div>
          }
        </CardContent>
      </Card>
    </div>
  );
}
