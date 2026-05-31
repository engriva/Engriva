import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Ticket, Plus, Edit2, Trash2, X, Percent } from "lucide-react";

interface Offer { id: number; title: string; discountPercent: number; imageUrl: string; description: string; validUntil: string | null; }

const EMPTY_FORM = { title: "", discountPercent: "", imageUrl: "", description: "", validUntil: "" };

export default function OffersSection({ token }: { token: string }) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Offer | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const fetchOffers = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/offers", { headers });
    if (res.ok) setOffers(await res.json() as Offer[]);
    setLoading(false);
  };

  useEffect(() => { void fetchOffers(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setError(""); setShowForm(true); };
  const openEdit = (o: Offer) => { setEditing(o); setForm({ title: o.title, discountPercent: String(o.discountPercent), imageUrl: o.imageUrl, description: o.description, validUntil: o.validUntil ?? "" }); setError(""); setShowForm(true); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setSaving(true);
    const body = { title: form.title, discountPercent: parseInt(form.discountPercent), imageUrl: form.imageUrl, description: form.description, validUntil: form.validUntil || null };
    const res = editing
      ? await fetch(`/api/admin/offers/${editing.id}`, { method: "PUT", headers, body: JSON.stringify(body) })
      : await fetch("/api/admin/offers", { method: "POST", headers, body: JSON.stringify(body) });
    if (res.ok) { await fetchOffers(); setShowForm(false); }
    else { const d = await res.json() as { error?: string }; setError(d.error ?? "Failed"); }
    setSaving(false);
  };

  const del = async (id: number) => {
    await fetch(`/api/admin/offers/${id}`, { method: "DELETE", headers });
    setOffers(prev => prev.filter(o => o.id !== id));
    setConfirmDelete(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><h2 className="text-xl font-bold">Offers</h2><p className="text-sm text-muted-foreground">{offers.length} active offers</p></div>
        <Button onClick={openCreate} className="flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add Offer</Button>
      </div>

      {loading ? <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div> :
        !offers.length ? <div className="py-16 text-center text-muted-foreground"><Ticket className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No offers yet</p></div> :
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {offers.map(o => (
            <div key={o.id} className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="relative h-40">
                <img src={o.imageUrl} alt={o.title} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display="none"; }} />
                <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs font-bold rounded-full w-10 h-10 flex items-center justify-center">{o.discountPercent}%</div>
              </div>
              <div className="p-4">
                <p className="font-semibold">{o.title}</p>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{o.description}</p>
                {o.validUntil && <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">Valid until: {o.validUntil}</p>}
                <div className="flex items-center gap-2 mt-3">
                  <button onClick={() => openEdit(o)} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-sm bg-secondary hover:bg-secondary/70 rounded-lg transition-colors"><Edit2 className="w-3.5 h-3.5" /> Edit</button>
                  {confirmDelete === o.id ? (
                    <div className="flex gap-1 flex-1">
                      <button onClick={() => void del(o.id)} className="flex-1 text-xs bg-red-600 text-white py-1.5 rounded-lg">Delete</button>
                      <button onClick={() => setConfirmDelete(null)} className="flex-1 text-xs bg-secondary py-1.5 rounded-lg">Cancel</button>
                    </div>
                  ) : (
                    <button onClick={() => setConfirmDelete(o.id)} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-sm text-red-600 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 rounded-lg transition-colors"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      }

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-background rounded-2xl border border-border p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5"><h3 className="font-bold text-lg">{editing ? "Edit Offer" : "Add Offer"}</h3><button onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button></div>
            <form onSubmit={(e) => void submit(e)} className="space-y-4">
              <div><label className="text-xs font-medium">Offer Title *</label><Input value={form.title} onChange={e => setForm(p => ({...p, title: e.target.value}))} required placeholder="e.g. Summer Sale" className="mt-1" /></div>
              <div><label className="text-xs font-medium">Discount % *</label><Input type="number" min="1" max="100" value={form.discountPercent} onChange={e => setForm(p => ({...p, discountPercent: e.target.value}))} required placeholder="25" className="mt-1" /></div>
              <div><label className="text-xs font-medium">Image URL *</label><Input value={form.imageUrl} onChange={e => setForm(p => ({...p, imageUrl: e.target.value}))} required placeholder="https://…" className="mt-1" /></div>
              {form.imageUrl && <img src={form.imageUrl} alt="preview" className="w-full h-32 object-cover rounded-lg border border-border" onError={(e) => { (e.target as HTMLImageElement).style.display="none"; }} />}
              <div><label className="text-xs font-medium">Description *</label><textarea value={form.description} onChange={e => setForm(p => ({...p, description: e.target.value}))} required placeholder="Offer description…" className="mt-1 w-full rounded-lg border border-border bg-background p-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary" rows={3} /></div>
              <div><label className="text-xs font-medium">Valid Until (optional)</label><Input value={form.validUntil} onChange={e => setForm(p => ({...p, validUntil: e.target.value}))} placeholder="e.g. Dec 31, 2025" className="mt-1" /></div>
              {error && <p className="text-sm text-red-500 bg-red-50 dark:bg-red-950/30 p-3 rounded-lg">{error}</p>}
              <Button type="submit" className="w-full" disabled={saving}>{saving ? "Saving…" : (editing ? "Update Offer" : "Add Offer")}</Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
