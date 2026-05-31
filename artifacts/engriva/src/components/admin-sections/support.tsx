import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageSquare, RefreshCw, X, Send, CheckCircle } from "lucide-react";

interface SupportQuery {
  id: number; userId: number | null; customerName: string; customerEmail: string;
  subject: string; message: string; status: string; adminReply: string | null;
  repliedAt: string | null; createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  replied: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  resolved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
};

export default function SupportSection({ token }: { token: string }) {
  const [queries, setQueries] = useState<SupportQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<SupportQuery | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const fetchQueries = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/support", { headers });
    if (res.ok) setQueries(await res.json() as SupportQuery[]);
    setLoading(false);
  };

  useEffect(() => { void fetchQueries(); }, []);

  const sendReply = async () => {
    if (!selected || !reply.trim()) return;
    setSending(true);
    const res = await fetch(`/api/admin/support/${selected.id}/reply`, { method: "POST", headers, body: JSON.stringify({ reply }) });
    if (res.ok) {
      const updated = await res.json() as SupportQuery;
      setQueries(prev => prev.map(q => q.id === selected.id ? updated : q));
      setSelected(updated); setReply("");
    }
    setSending(false);
  };

  const updateStatus = async (id: number, status: string) => {
    const res = await fetch(`/api/admin/support/${id}/status`, { method: "PATCH", headers, body: JSON.stringify({ status }) });
    if (res.ok) {
      const updated = await res.json() as SupportQuery;
      setQueries(prev => prev.map(q => q.id === id ? updated : q));
      if (selected?.id === id) setSelected(updated);
    }
  };

  const del = async (id: number) => {
    await fetch(`/api/admin/support/${id}`, { method: "DELETE", headers });
    setQueries(prev => prev.filter(q => q.id !== id));
    if (selected?.id === id) setSelected(null);
    setConfirmDelete(null);
  };

  const filtered = filter === "all" ? queries : queries.filter(q => q.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold">Support Queries</h2>
          <p className="text-sm text-muted-foreground">{queries.filter(q => q.status === "pending").length} pending · {queries.length} total</p>
        </div>
        <button onClick={() => void fetchQueries()} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"><RefreshCw className="w-4 h-4" /></button>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {["all","pending","replied","resolved"].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${filter === s ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/80"}`}>
            {s} <span className="ml-1 opacity-60">({s === "all" ? queries.length : queries.filter(q => q.status === s).length})</span>
          </button>
        ))}
      </div>

      {loading ? <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div> :
        !filtered.length ? <div className="py-16 text-center text-muted-foreground"><MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No queries found</p></div> :
        <div className="space-y-2">
          {filtered.map(q => (
            <div key={q.id} onClick={() => setSelected(q)} className="p-4 rounded-xl border border-border bg-card hover:bg-secondary/20 cursor-pointer transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm truncate">{q.subject}</p>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${STATUS_COLORS[q.status] ?? ""}`}>{q.status}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{q.customerName} · {q.customerEmail}</p>
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{q.message}</p>
                </div>
                <p className="text-[11px] text-muted-foreground flex-shrink-0">{new Date(q.createdAt).toLocaleDateString("en-IN")}</p>
              </div>
            </div>
          ))}
        </div>
      }

      {/* Query Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-end" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md h-full bg-background border-l border-border overflow-y-auto p-6 space-y-5 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold">{selected.subject}</h3>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[selected.status] ?? ""}`}>{selected.status}</span>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-secondary rounded-lg"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-3 rounded-lg bg-secondary/40 text-sm space-y-1">
              <p className="font-semibold">{selected.customerName}</p>
              <p className="text-muted-foreground">{selected.customerEmail}</p>
              <p className="text-xs text-muted-foreground">{new Date(selected.createdAt).toLocaleString("en-IN")}</p>
            </div>

            <div className="p-4 rounded-xl bg-secondary/30 border border-border">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Customer Message</p>
              <p className="text-sm leading-relaxed">{selected.message}</p>
            </div>

            {selected.adminReply && (
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary mb-2">Your Reply</p>
                <p className="text-sm leading-relaxed">{selected.adminReply}</p>
                {selected.repliedAt && <p className="text-xs text-muted-foreground mt-2">{new Date(selected.repliedAt).toLocaleString("en-IN")}</p>}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Reply</p>
              <textarea value={reply} onChange={e => setReply(e.target.value)} placeholder="Type your reply…" className="w-full rounded-xl border border-border bg-background p-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary" rows={4} />
              <button onClick={() => void sendReply()} disabled={sending || !reply.trim()} className="w-full flex items-center justify-center gap-2 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity">
                <Send className="w-4 h-4" /> {sending ? "Sending…" : "Send Reply"}
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Update Status</p>
              <div className="flex gap-2 flex-wrap">
                {["pending","replied","resolved"].map(s => (
                  <button key={s} onClick={() => void updateStatus(selected.id, s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${selected.status === s ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/60"}`}>{s}</button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-border">
              {confirmDelete === selected.id ? (
                <div className="flex gap-2">
                  <button onClick={() => void del(selected.id)} className="flex-1 py-2 bg-red-600 text-white rounded-lg text-sm font-medium">Delete</button>
                  <button onClick={() => setConfirmDelete(null)} className="flex-1 py-2 bg-secondary rounded-lg text-sm">Cancel</button>
                </div>
              ) : (
                <button onClick={() => setConfirmDelete(selected.id)} className="w-full py-2 text-red-600 border border-red-200 dark:border-red-900 rounded-lg text-sm hover:bg-red-50 dark:hover:bg-red-950 transition-colors">Delete Query</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
