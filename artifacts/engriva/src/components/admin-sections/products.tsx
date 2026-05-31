import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Plus, Edit2, Trash2, X, Search, Star, ImageOff, IndianRupee } from "lucide-react";

interface Product {
  id: number; name: string; description: string | null; price: string; originalPrice: string | null;
  categoryId: number; imageUrl: string; featured: boolean; comingSoon: boolean; badge: string | null;
}
interface Category { id: number; name: string; }

const EMPTY_FORM = { name: "", description: "", price: "", originalPrice: "", categoryId: "", imageUrl: "", featured: false, comingSoon: false, badge: "" };

export default function ProductsSection({ token }: { token: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const fetchAll = async () => {
    setLoading(true);
    const [pr, cr] = await Promise.all([
      fetch("/api/admin/products", { headers }),
      fetch("/api/categories"),
    ]);
    if (pr.ok) setProducts(await pr.json() as Product[]);
    if (cr.ok) setCategories(await cr.json() as Category[]);
    setLoading(false);
  };

  useEffect(() => { void fetchAll(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setError(""); setShowForm(true); };
  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({ name: p.name, description: p.description ?? "", price: p.price, originalPrice: p.originalPrice ?? "", categoryId: String(p.categoryId), imageUrl: p.imageUrl, featured: p.featured, comingSoon: p.comingSoon, badge: p.badge ?? "" });
    setError(""); setShowForm(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setSaving(true);
    const body = { name: form.name, description: form.description || null, price: parseFloat(form.price), originalPrice: form.originalPrice ? parseFloat(form.originalPrice) : null, categoryId: parseInt(form.categoryId), imageUrl: form.imageUrl, featured: form.featured, comingSoon: form.comingSoon, badge: form.badge || null };
    const res = editing
      ? await fetch(`/api/admin/products/${editing.id}`, { method: "PUT", headers, body: JSON.stringify(body) })
      : await fetch("/api/admin/products", { method: "POST", headers, body: JSON.stringify(body) });
    if (res.ok) { await fetchAll(); setShowForm(false); }
    else { const d = await res.json() as { error?: string }; setError(d.error ?? "Failed"); }
    setSaving(false);
  };

  const del = async (id: number) => {
    await fetch(`/api/admin/products/${id}`, { method: "DELETE", headers });
    setProducts(prev => prev.filter(p => p.id !== id));
    setConfirmDelete(null);
  };

  const filtered = products.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><h2 className="text-xl font-bold">Products</h2><p className="text-sm text-muted-foreground">{products.length} products</p></div>
        <Button onClick={openCreate} className="flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add Product</Button>
      </div>

      <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="Search products…" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>

      {loading ? <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div> :
        !filtered.length ? <div className="py-16 text-center text-muted-foreground"><Package className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No products found</p></div> :
        <div className="space-y-2">
          {filtered.map(p => (
            <div key={p.id} className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:bg-secondary/20 transition-colors">
              <div className="w-14 h-14 rounded-lg overflow-hidden bg-secondary flex-shrink-0">
                {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display="none"; }} /> : <div className="w-full h-full flex items-center justify-center text-muted-foreground"><ImageOff className="w-5 h-5" /></div>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold truncate">{p.name}</p>
                  {p.featured && <Badge className="text-[10px] px-1.5 py-0 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 hover:bg-amber-100"><Star className="w-2.5 h-2.5 mr-0.5" />Featured</Badge>}
                  {p.comingSoon && <Badge variant="outline" className="text-[10px] px-1.5 py-0">Coming Soon</Badge>}
                  {p.badge && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{p.badge}</Badge>}
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{p.description ?? "No description"}</p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-sm font-bold text-primary flex items-center gap-0.5"><IndianRupee className="w-3 h-3" />{parseFloat(p.price).toLocaleString("en-IN")}</p>
                  {p.originalPrice && <p className="text-xs text-muted-foreground line-through">₹{parseFloat(p.originalPrice).toLocaleString("en-IN")}</p>}
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button onClick={() => openEdit(p)} className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 transition-colors"><Edit2 className="w-4 h-4" /></button>
                {confirmDelete === p.id ? (
                  <div className="flex gap-1">
                    <button onClick={() => void del(p.id)} className="text-xs bg-red-600 text-white px-2 py-1 rounded">Delete</button>
                    <button onClick={() => setConfirmDelete(null)} className="text-xs bg-secondary px-2 py-1 rounded">Cancel</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmDelete(p.id)} className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"><Trash2 className="w-4 h-4" /></button>
                )}
              </div>
            </div>
          ))}
        </div>
      }

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-background rounded-2xl border border-border p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg">{editing ? "Edit Product" : "Add Product"}</h3>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={(e) => void submit(e)} className="space-y-4">
              <div><label className="text-xs font-medium">Product Name *</label><Input value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} required placeholder="e.g. Handcrafted Wall Art" className="mt-1" /></div>
              <div><label className="text-xs font-medium">Description</label><textarea value={form.description} onChange={e => setForm(p => ({...p, description: e.target.value}))} placeholder="Product description…" className="mt-1 w-full rounded-lg border border-border bg-background p-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary" rows={3} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-medium">Price (₹) *</label><Input type="number" min="0" step="0.01" value={form.price} onChange={e => setForm(p => ({...p, price: e.target.value}))} required placeholder="499.00" className="mt-1" /></div>
                <div><label className="text-xs font-medium">Original Price (₹)</label><Input type="number" min="0" step="0.01" value={form.originalPrice} onChange={e => setForm(p => ({...p, originalPrice: e.target.value}))} placeholder="699.00" className="mt-1" /></div>
              </div>
              <div><label className="text-xs font-medium">Category *</label>
                <select value={form.categoryId} onChange={e => setForm(p => ({...p, categoryId: e.target.value}))} required className="mt-1 w-full rounded-lg border border-border bg-background p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary">
                  <option value="">Select category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div><label className="text-xs font-medium">Image URL *</label><Input value={form.imageUrl} onChange={e => setForm(p => ({...p, imageUrl: e.target.value}))} required placeholder="https://…" className="mt-1" /></div>
              {form.imageUrl && <img src={form.imageUrl} alt="preview" className="w-full h-32 object-cover rounded-lg border border-border" onError={(e) => { (e.target as HTMLImageElement).style.display="none"; }} />}
              <div><label className="text-xs font-medium">Badge (optional)</label><Input value={form.badge} onChange={e => setForm(p => ({...p, badge: e.target.value}))} placeholder="e.g. Bestseller, New" className="mt-1" /></div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.featured} onChange={e => setForm(p => ({...p, featured: e.target.checked}))} className="rounded" /><span className="text-sm">Featured</span></label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.comingSoon} onChange={e => setForm(p => ({...p, comingSoon: e.target.checked}))} className="rounded" /><span className="text-sm">Coming Soon</span></label>
              </div>
              {error && <p className="text-sm text-red-500 bg-red-50 dark:bg-red-950/30 p-3 rounded-lg">{error}</p>}
              <Button type="submit" className="w-full" disabled={saving}>{saving ? "Saving…" : (editing ? "Update Product" : "Add Product")}</Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
