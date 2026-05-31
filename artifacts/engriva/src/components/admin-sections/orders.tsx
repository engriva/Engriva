import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingBag, RefreshCw, Plus, X, ChevronDown, IndianRupee, Clock, Check, XCircle } from "lucide-react";

interface Order {
  id: number; orderNumber: string; customerName: string; customerEmail: string;
  customerPhone: string | null; shippingAddress: string | null; city: string | null;
  state: string | null; pincode: string | null; status: string;
  totalAmount: string; notes: string | null; adminNotes: string | null;
  createdAt: string; updatedAt: string;
  items?: { id: number; productName: string; price: string; quantity: number; imageUrl: string | null }[];
}

const STATUSES = ["pending","accepted","completed","declined","cancelled"];
const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  accepted: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  completed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  declined: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  cancelled: "bg-gray-100 text-gray-800 dark:bg-gray-800/60 dark:text-gray-400",
};

export default function OrdersSection({ token }: { token: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<Order | null>(null);
  const [actionId, setActionId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const fetchOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    const res = await fetch("/api/admin/orders", { headers });
    if (res.ok) setOrders(await res.json() as Order[]);
    if (!silent) setLoading(false);
  };

  useEffect(() => {
    void fetchOrders();
    pollRef.current = setInterval(() => void fetchOrders(true), 15000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const updateStatus = async (id: number, status: string) => {
    setActionId(id);
    const body: Record<string, string> = { status };
    if (adminNote) body.adminNotes = adminNote;
    const res = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers, body: JSON.stringify(body) });
    if (res.ok) {
      const updated = await res.json() as Order;
      setOrders(prev => prev.map(o => o.id === id ? updated : o));
      if (selected?.id === id) setSelected(updated);
    }
    setActionId(null);
  };

  const filtered = filter === "all" ? orders : orders.filter(o => o.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold">Orders</h2>
          <p className="text-sm text-muted-foreground">{orders.length} total · Real-time (15s)</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => void fetchOrders()} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"><RefreshCw className="w-4 h-4" /></button>
          <Button size="sm" onClick={() => setShowCreate(true)} className="flex items-center gap-1.5"><Plus className="w-4 h-4" /> New Order</Button>
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {["all", ...STATUSES].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${filter === s ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/80"}`}>
            {s} {s !== "all" && <span className="ml-1 opacity-70">({orders.filter(o => o.status === s).length})</span>}
          </button>
        ))}
      </div>

      {loading ? <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div> :
        !filtered.length ? <div className="py-16 text-center text-muted-foreground"><ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No orders</p></div> :
        <div className="space-y-2">
          {filtered.map(o => (
            <div key={o.id} onClick={() => setSelected(o)} className="p-4 rounded-xl border border-border bg-card hover:bg-secondary/20 cursor-pointer transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm">{o.orderNumber}</p>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[o.status] ?? ""}`}>{o.status}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">{o.customerName} · {o.customerEmail}</p>
                  {o.city && <p className="text-xs text-muted-foreground">{o.city}{o.state ? `, ${o.state}` : ""}</p>}
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-primary">₹{parseFloat(o.totalAmount).toLocaleString("en-IN")}</p>
                  <p className="text-[11px] text-muted-foreground">{new Date(o.createdAt).toLocaleDateString("en-IN")}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      }

      {/* Order Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-end" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md h-full bg-background border-l border-border overflow-y-auto p-6 space-y-5 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg">{selected.orderNumber}</h3>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[selected.status] ?? ""}`}>{selected.status}</span>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-secondary rounded-lg"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="p-3 rounded-lg bg-secondary/40 space-y-1">
                <p className="font-semibold">{selected.customerName}</p>
                <p className="text-muted-foreground">{selected.customerEmail}</p>
                {selected.customerPhone && <p className="text-muted-foreground">{selected.customerPhone}</p>}
                {selected.shippingAddress && <p className="text-muted-foreground">{selected.shippingAddress}, {selected.city}, {selected.state} {selected.pincode}</p>}
              </div>
              {selected.notes && <p className="text-muted-foreground text-xs italic">Note: {selected.notes}</p>}
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Update Status</p>
              <div className="grid grid-cols-2 gap-2">
                {STATUSES.map(s => (
                  <button key={s} onClick={() => void updateStatus(selected.id, s)} disabled={selected.status === s || actionId === selected.id}
                    className={`py-2 px-3 rounded-lg text-xs font-medium capitalize transition-colors ${selected.status === s ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/60 text-foreground"}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Admin Notes</p>
              <textarea
                className="w-full rounded-lg border border-border bg-background p-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary"
                rows={3} placeholder="Add internal notes…"
                defaultValue={selected.adminNotes ?? ""}
                onChange={e => setAdminNote(e.target.value)}
              />
              <button onClick={() => void updateStatus(selected.id, selected.status)} disabled={actionId === selected.id}
                className="mt-2 w-full py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
                Save Notes
              </button>
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p>Order Total: <span className="font-bold text-primary">₹{parseFloat(selected.totalAmount).toLocaleString("en-IN")}</span></p>
              <p>Created: {new Date(selected.createdAt).toLocaleString("en-IN")}</p>
            </div>
          </div>
        </div>
      )}

      {/* Create Order Modal */}
      {showCreate && <CreateOrderModal token={token} headers={headers} onClose={() => setShowCreate(false)} onCreated={() => { void fetchOrders(); setShowCreate(false); }} />}
    </div>
  );
}

function CreateOrderModal({ token, headers, onClose, onCreated }: { token: string; headers: Record<string,string>; onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ customerName: "", customerEmail: "", customerPhone: "", shippingAddress: "", city: "", state: "", pincode: "", notes: "" });
  const [items, setItems] = useState([{ productName: "", price: "", quantity: 1 }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError("");
    const body = { ...form, items: items.filter(i => i.productName && i.price).map(i => ({ productName: i.productName, price: parseFloat(i.price), quantity: i.quantity })) };
    const res = await fetch("/api/admin/orders", { method: "POST", headers, body: JSON.stringify(body) });
    if (res.ok) { onCreated(); } else { const d = await res.json() as { error?: string }; setError(d.error ?? "Failed"); setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background rounded-2xl border border-border p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg">Create New Order</h3>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><label className="text-xs font-medium">Customer Name *</label><Input value={form.customerName} onChange={e => setForm(p => ({...p, customerName: e.target.value}))} required placeholder="Full name" className="mt-1" /></div>
            <div><label className="text-xs font-medium">Email *</label><Input type="email" value={form.customerEmail} onChange={e => setForm(p => ({...p, customerEmail: e.target.value}))} required placeholder="email@example.com" className="mt-1" /></div>
            <div><label className="text-xs font-medium">Phone</label><Input value={form.customerPhone} onChange={e => setForm(p => ({...p, customerPhone: e.target.value}))} placeholder="+91 9999999999" className="mt-1" /></div>
            <div className="col-span-2"><label className="text-xs font-medium">Address</label><Input value={form.shippingAddress} onChange={e => setForm(p => ({...p, shippingAddress: e.target.value}))} placeholder="Street address" className="mt-1" /></div>
            <div><label className="text-xs font-medium">City</label><Input value={form.city} onChange={e => setForm(p => ({...p, city: e.target.value}))} placeholder="City" className="mt-1" /></div>
            <div><label className="text-xs font-medium">State</label><Input value={form.state} onChange={e => setForm(p => ({...p, state: e.target.value}))} placeholder="State" className="mt-1" /></div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2"><p className="text-xs font-medium">Order Items</p><button type="button" onClick={() => setItems(p => [...p, { productName: "", price: "", quantity: 1 }])} className="text-xs text-primary">+ Add Item</button></div>
            {items.map((item, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <Input placeholder="Product name" value={item.productName} onChange={e => setItems(p => p.map((x,j) => j===i ? {...x, productName: e.target.value} : x))} className="flex-1 text-sm" />
                <Input placeholder="Price" type="number" value={item.price} onChange={e => setItems(p => p.map((x,j) => j===i ? {...x, price: e.target.value} : x))} className="w-24 text-sm" />
                <Input placeholder="Qty" type="number" min={1} value={item.quantity} onChange={e => setItems(p => p.map((x,j) => j===i ? {...x, quantity: Number(e.target.value)} : x))} className="w-16 text-sm" />
                {items.length > 1 && <button type="button" onClick={() => setItems(p => p.filter((_,j) => j!==i))} className="text-red-500"><X className="w-4 h-4" /></button>}
              </div>
            ))}
          </div>
          <div><label className="text-xs font-medium">Notes</label><Input value={form.notes} onChange={e => setForm(p => ({...p, notes: e.target.value}))} placeholder="Optional notes" className="mt-1" /></div>
          {error && <p className="text-sm text-red-500 bg-red-50 dark:bg-red-950/30 p-3 rounded-lg">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creating…" : "Create Order"}</Button>
        </form>
      </div>
    </div>
  );
}
