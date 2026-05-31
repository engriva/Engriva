import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Search, Shield, ShieldOff, Trash2, UserCheck, RefreshCw } from "lucide-react";

interface User { id: number; email: string; name: string | null; verified: boolean; blocked: boolean; role: string; createdAt: string; }

export default function UsersSection({ token }: { token: string }) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all"|"blocked"|"active">("all");
  const [actionId, setActionId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const fetchUsers = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/users", { headers });
    if (res.ok) setUsers(await res.json() as User[]);
    setLoading(false);
  };

  useEffect(() => { void fetchUsers(); }, []);

  const patch = async (id: number, body: object) => {
    setActionId(id);
    const res = await fetch(`/api/admin/users/${id}`, { method: "PATCH", headers, body: JSON.stringify(body) });
    if (res.ok) { const u = await res.json() as User; setUsers(prev => prev.map(x => x.id === id ? { ...x, ...u } : x)); }
    setActionId(null);
  };

  const del = async (id: number) => {
    setActionId(id);
    const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE", headers });
    if (res.ok) setUsers(prev => prev.filter(x => x.id !== id));
    setActionId(null); setConfirmDelete(null);
  };

  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    const matchSearch = !q || u.email.toLowerCase().includes(q) || (u.name ?? "").toLowerCase().includes(q);
    const matchFilter = filter === "all" || (filter === "blocked" ? u.blocked : !u.blocked);
    return matchSearch && matchFilter;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold">User Management</h2>
          <p className="text-sm text-muted-foreground">{users.length} total users</p>
        </div>
        <button onClick={() => void fetchUsers()} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"><RefreshCw className="w-4 h-4" /> Refresh</button>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name or email…" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1">
          {(["all","active","blocked"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-secondary/80"}`}>{f}</button>
          ))}
        </div>
      </div>

      {loading ? <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div> :
        !filtered.length ? <div className="py-16 text-center text-muted-foreground"><Users className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No users found</p></div> :
        <div className="space-y-2">
          {filtered.map(u => (
            <div key={u.id} className={`flex items-center gap-3 p-4 rounded-xl border transition-colors ${u.blocked ? "border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20" : "border-border bg-card hover:bg-secondary/20"}`}>
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary flex-shrink-0 text-sm">
                {(u.name?.charAt(0) ?? u.email.charAt(0)).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium text-sm truncate">{u.name ?? "—"}</p>
                  {u.verified && <Badge variant="outline" className="text-[10px] text-green-600 border-green-300 px-1.5 py-0">Verified</Badge>}
                  {u.blocked && <Badge variant="outline" className="text-[10px] text-red-600 border-red-300 px-1.5 py-0">Blocked</Badge>}
                  {u.role !== "customer" && <Badge className="text-[10px] bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 hover:bg-purple-100 px-1.5 py-0">{u.role}</Badge>}
                </div>
                <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                <p className="text-[10px] text-muted-foreground/60">{new Date(u.createdAt).toLocaleDateString("en-IN")}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button onClick={() => void patch(u.id, { blocked: !u.blocked })} disabled={actionId === u.id} title={u.blocked ? "Unblock" : "Block"} className={`p-2 rounded-lg transition-colors ${u.blocked ? "text-green-600 hover:bg-green-50 dark:hover:bg-green-950" : "text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950"}`}>
                  {u.blocked ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                </button>
                <button onClick={() => void patch(u.id, { role: u.role === "manager" ? "customer" : "manager" })} disabled={actionId === u.id} title={u.role === "manager" ? "Remove Manager" : "Make Manager"} className="p-2 rounded-lg text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950 transition-colors">
                  <UserCheck className="w-4 h-4" />
                </button>
                {confirmDelete === u.id ? (
                  <div className="flex items-center gap-1">
                    <button onClick={() => void del(u.id)} className="text-xs bg-red-600 text-white px-2 py-1 rounded">Yes</button>
                    <button onClick={() => setConfirmDelete(null)} className="text-xs bg-secondary px-2 py-1 rounded">No</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmDelete(u.id)} className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      }
    </div>
  );
}
