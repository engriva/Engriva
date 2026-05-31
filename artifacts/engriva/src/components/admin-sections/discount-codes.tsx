import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tag, Plus, Edit2, Trash2, X, ToggleLeft, ToggleRight } from "lucide-react";

interface DiscountCode {
  id: number; code: string; name: string; discountType: string; discountValue: string;
  minOrderAmount: string | null; maxUses: number | null; usedCount: number;
  active: boolean; startsAt: string | null; expiresAt: string | null; createdAt: string;
}

const EMPTY = { code: "", name: "", discountType: "percent", discountValue: "", minOrderAmount: "", maxUses: "", active: true, startsAt: "", expiresAt: "" };

export default function DiscountCodesSection({ token }: { token: string }) {
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<DiscountCode | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const fetchCodes = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/discount-codes", { headers });
    if (res.ok) setCodes(await res.json() as DiscountCode[]);
    setLoading(false);
  };

  useEffect(() => { void fetchCodes(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setError(""); setShowForm(true); };
  const openEdit = (c: DiscountCode) => {
    setEditing(c);
    setForm({ code: c.code, name: c.name, discountType: c.discountType, discountValue: c.discountValue, minOrderAmount: c.minOrderAmount ?? "", maxUses: c.maxUses ? String(c.maxUses) : "", active: c.active, startsAt: c.startsAt ? c.startsAt.split("T")[0] : "", expiresAt: c.expiresAt ? c.expiresAt.split("T")[0] : "" });
    setError(""); setShowForm(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setSaving(true);
    const body: Record<string, unknown> = { code: form.code, name: form.name, discountType: form.discountType, discountValue: parseFloat(form.discountValue), active: form.active };
    if (form.minOrderAmount) body.minOrderAmount = parseFloat(form.minOrderAmount);
    if (form.maxUses) body.maxUses = parseInt(form.maxUses);
    if (form.startsAt) body.startsAt = form.startsAt;
    if (form.expiresAt) body.expiresAt = form.expiresAt;
    const res = editing
      ? await fetch(`/api/admin/discount-codes/${editing.id}`, { method: "PUT", headers, body: JSON.stringify(body) })
      : await fetch("/api/admin/discount-codes", { method: "POST", headers, body: JSON.stringify(body) });
    if (res.ok) { await fetchCodes(); setShowForm(false); }
    else { const d = await res.json() as { error?: string }; setError(d.error ?? "Failed"); }
    setSaving(false);
  };

  const toggle = async (c: DiscountCode) => {
    const res = await fetch(`/api/admin/discount-codes/${c.id}`, { method: "PUT", headers, body: JSON.stringify({ active: !c.active }) });
    if (res.ok) setCodes(prev => prev.map(x => x.id === c.id ? { ...x, active: !c.active } : x));
  };

  const del = async (id: number) => {
    await fetch(`/api/admin/discount-codes/${id}`, { method: "DELETE", headers });
    setCodes(prev => prev.filter(c => c.id !== id));
    setConfirmDelete(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><h2 className="text-xl font-bold">Discount Codes</h2><p className="text-sm text-muted-foreground">{codes.filter(c => c.active).length} active codes</p></div>
        <Button onClick={openCreate} className="flex items-center gap-1.5"><Plus className="w-4 h-4" /> New Code</Button>
      </div>

      {loading ? <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div> :
        !codes.length ? <div className="py-16 text-center text-muted-foreground"><Tag className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No discount codes yet</p></div> :
        <div className="space-y-2">
          {codes.map(c => (
            <div key={c.id} className={`flex items-center gap-4 p-4 rounded-xl border transition-colors ${c.active ? "border-border bg-card" : "border-border/50 bg-secondary/20 opacity-60"}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <code className="font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-lg text-sm">{c.code}</code>
                  <span className="text-sm text-muted-foreground">{c.name}</span>
                  {!c.active && <Badge variant="outline" className="text-[10px] px-1.5 py-0">Inactive</Badge>}
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                  <span className="font-medium">{c.discountType === "percent" ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}</span>
                  {c.minOrderAmount && <span>Min ₹{c.minOrderAmount}</span>}
                  {c.maxUses && <span>{c.usedCount}/{c.maxUses} used</span>}
                  {!c.maxUses && c.usedCount > 0 && <span>{c.usedCount} times used</span>}
                  {c.expiresAt && <span>Expires {new Date(c.expiresAt).toLocaleDateString("en-IN")}</span>}
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button onClick={() => void toggle(c)} className={`p-2 rounded-lg transition-colors ${c.active ? "text-green-600 hover:bg-green-50 dark:hover:bg-green-950" : "text-gray-400 hover:bg-secondary"}`} title={c.active ? "Deactivate" : "Activate"}>
                  {c.active ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                </button>
                <button onClick={() => openEdit(c)} className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 transition-colors"><Edit2 className="w-4 h-4" /></button>
                {confirmDelete === c.id ? (
                  <div className="flex gap-1">
                    <button onClick={() => void del(c.id)} className="text-xs bg-red-600 text-white px-2 py-1 rounded">Del</button>
                    <button onClick={() => setConfirmDelete(null)} className="text-xs bg-secondary px-2 py-1 rounded">No</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmDelete(c.id)} className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"><Trash2 className="w-4 h-4" /></button>
                )}
              </div>
            </div>
          ))}
        </div>
      }

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-background rounded-2xl border border-border p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5"><h3 className="font-bold text-lg">{editing ? "Edit Code" : "New Discount Code"}</h3><button onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button></div>
            <form onSubmit={(e) => void submit(e)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-medium">Code *</label><Input value={form.code} onChange={e => setForm(p => ({...p, code: e.target.value.toUpperCase()}))} required placeholder="SAVE20" className="mt-1 font-mono" /></div>
                <div><label className="text-xs font-medium">Name *</label><Input value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} required placeholder="Summer Sale" className="mt-1" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-medium">Type</label>
                  <select value={form.discountType} onChange={e => setForm(p => ({...p, discountType: e.target.value}))} className="mt-1 w-full rounded-lg border border-border bg-background p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary">
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
                <div><label className="text-xs font-medium">Value *</label><Input type="number" min="0" step="0.01" value={form.discountValue} onChange={e => setForm(p => ({...p, discountValue: e.target.value}))} required placeholder={form.discountType === "percent" ? "20" : "100"} className="mt-1" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-medium">Min Order (₹)</label><Input type="number" min="0" value={form.minOrderAmount} onChange={e => setForm(p => ({...p, minOrderAmount: e.target.value}))} placeholder="500" className="mt-1" /></div>
                <div><label className="text-xs font-medium">Max Uses</label><Input type="number" min="1" value={form.maxUses} onChange={e => setForm(p => ({...p, maxUses: e.target.value}))} placeholder="Unlimited" className="mt-1" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-medium">Start Date</label><Input type="date" value={form.startsAt} onChange={e => setForm(p => ({...p, startsAt: e.target.value}))} className="mt-1" /></div>
                <div><label className="text-xs font-medium">Expiry Date</label><Input type="date" value={form.expiresAt} onChange={e => setForm(p => ({...p, expiresAt: e.target.value}))} className="mt-1" /></div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.active} onChange={e => setForm(p => ({...p, active: e.target.checked}))} className="rounded" /><span className="text-sm font-medium">Active</span></label>
              {error && <p className="text-sm text-red-500 bg-red-50 dark:bg-red-950/30 p-3 rounded-lg">{error}</p>}
              <Button type="submit" className="w-full" disabled={saving}>{saving ? "Saving…" : (editing ? "Update Code" : "Create Code")}</Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
