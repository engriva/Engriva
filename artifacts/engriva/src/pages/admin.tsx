import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "wouter";
import { useAuth, getAuthToken } from "@/contexts/auth-context";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  LayoutDashboard, Users, IndianRupee, Package, ShoppingBag,
  MessageSquare, Ticket, Tag, BarChart2, Lock, LogOut,
  Moon, Sun, Menu, X, Eye, EyeOff, ChevronLeft, Store,
} from "lucide-react";
import OverviewSection from "@/components/admin-sections/overview";
import UsersSection from "@/components/admin-sections/users";
import ProductsSection from "@/components/admin-sections/products";
import OrdersSection from "@/components/admin-sections/orders";
import SupportSection from "@/components/admin-sections/support";
import OffersSection from "@/components/admin-sections/offers";
import DiscountCodesSection from "@/components/admin-sections/discount-codes";
import ReportsSection from "@/components/admin-sections/reports";

const STORAGE_KEY = "engriva_admin_token";
const API = "/api";

type Section =
  | "overview" | "users" | "products" | "orders"
  | "support" | "offers" | "discounts" | "reports";

const NAV_ITEMS: { id: Section; label: string; icon: React.ReactNode; badge?: string }[] = [
  { id: "overview",  label: "Dashboard",      icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: "users",     label: "Users",           icon: <Users className="w-4 h-4" /> },
  { id: "products",  label: "Products",        icon: <Package className="w-4 h-4" /> },
  { id: "orders",    label: "Orders",          icon: <ShoppingBag className="w-4 h-4" /> },
  { id: "support",   label: "Support",         icon: <MessageSquare className="w-4 h-4" /> },
  { id: "offers",    label: "Offers",          icon: <Ticket className="w-4 h-4" /> },
  { id: "discounts", label: "Discount Codes",  icon: <Tag className="w-4 h-4" /> },
  { id: "reports",   label: "Reports",         icon: <BarChart2 className="w-4 h-4" /> },
];

// ─── Login ────────────────────────────────────────────────────────────────────

function AdminLogin({ onLogin }: { onLogin: (token: string, email: string) => void }) {
  const { theme, setTheme } = useTheme();
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailRef.current?.value?.trim() ?? "";
    const password = pwRef.current?.value ?? "";
    if (!email || !password) { setError("Please fill in both fields."); return; }
    setError(null); setLoading(true);
    try {
      const res = await fetch(`${API}/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json() as { token?: string; email?: string; error?: string };
      if (!res.ok) { setError(data.error ?? "Invalid credentials."); return; }
      onLogin(data.token!, data.email!);
    } catch {
      setError("Could not reach server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="absolute top-4 right-4 p-2 text-muted-foreground hover:text-primary transition-colors">
        {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4"><Lock className="w-7 h-7 text-primary" /></div>
          <h1 className="font-serif text-3xl font-bold text-primary">Engriva</h1>
          <p className="text-muted-foreground text-sm">Admin Panel — Sign in to continue</p>
          <Badge variant="outline" className="font-mono text-xs">Restricted Access</Badge>
        </div>
        <Card className="border border-border shadow-sm">
          <CardContent className="pt-6">
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Email</label>
                <Input ref={emailRef} type="email" placeholder="admin@engriva.com" autoComplete="email" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Password</label>
                <div className="relative">
                  <Input ref={pwRef} type={showPw ? "text" : "password"} placeholder="Enter your password" autoComplete="current-password" className="pr-10" />
                  <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              {error && <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-3 py-2.5 rounded-lg">{error}</div>}
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "Signing in…" : "Sign In"}</Button>
            </form>
          </CardContent>
        </Card>
        <p className="text-center text-xs text-muted-foreground">
          <Link href="/" className="hover:text-primary transition-colors">← Back to Engriva store</Link>
        </p>
      </div>
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({ active, onSelect, onClose, isMobile }: {
  active: Section; onSelect: (s: Section) => void; onClose?: () => void; isMobile?: boolean;
}) {
  return (
    <div className={`flex flex-col h-full bg-card border-r border-border ${isMobile ? "w-72 p-5" : "w-60 p-5"}`}>
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-2">
          <Store className="w-5 h-5 text-primary" />
          <span className="font-serif font-bold text-primary text-xl">Engriva</span>
          <Badge variant="outline" className="text-[10px] font-mono">Admin</Badge>
        </div>
        {isMobile && <button onClick={onClose} className="p-1.5 hover:bg-secondary rounded-lg"><X className="w-5 h-5" /></button>}
      </div>
      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            onClick={() => { onSelect(item.id); onClose?.(); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              active === item.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            {item.icon}
            {item.label}
            {item.badge && <Badge className="ml-auto text-[10px] px-1.5 py-0 bg-red-500 text-white hover:bg-red-500">{item.badge}</Badge>}
          </button>
        ))}
      </nav>
      <div className="pt-4 border-t border-border mt-4">
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">A</div>
          <div className="min-w-0"><p className="text-xs font-medium truncate">Admin</p><p className="text-[10px] text-muted-foreground">Full Access</p></div>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

function AdminDashboard({ token, adminEmail, onLogout }: { token: string; adminEmail: string; onLogout: () => void }) {
  const { theme, setTheme } = useTheme();
  const [section, setSection] = useState<Section>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const SECTION_LABELS: Record<Section, string> = {
    overview: "Dashboard", users: "User Management", products: "Product Management",
    orders: "Orders", support: "Support Queries", offers: "Offers",
    discounts: "Discount Codes", reports: "Reports & Analytics",
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop sidebar */}
      <div className="hidden md:flex flex-col sticky top-0 h-screen flex-shrink-0">
        <Sidebar active={section} onSelect={setSection} />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden" onClick={() => setSidebarOpen(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative h-full" onClick={e => e.stopPropagation()}>
            <Sidebar active={section} onSelect={setSection} onClose={() => setSidebarOpen(false)} isMobile />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border">
          <div className="px-4 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 hover:bg-secondary rounded-lg">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-semibold text-sm">{SECTION_LABELS[section]}</h1>
                <p className="text-[11px] text-muted-foreground hidden sm:block">{adminEmail}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/" className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
                <ChevronLeft className="w-3 h-3" /> Store
              </Link>
              <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="p-2 text-muted-foreground hover:text-primary transition-colors">
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <Button variant="ghost" size="sm" onClick={onLogout} className="flex items-center gap-1.5 text-muted-foreground hover:text-destructive text-xs">
                <LogOut className="w-3.5 h-3.5" /><span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Section content */}
        <main className="flex-1 p-4 sm:p-6 max-w-5xl w-full mx-auto">
          {section === "overview"  && <OverviewSection token={token} />}
          {section === "users"     && <UsersSection token={token} />}
          {section === "products"  && <ProductsSection token={token} />}
          {section === "orders"    && <OrdersSection token={token} />}
          {section === "support"   && <SupportSection token={token} />}
          {section === "offers"    && <OffersSection token={token} />}
          {section === "discounts" && <DiscountCodesSection token={token} />}
          {section === "reports"   && <ReportsSection token={token} />}
        </main>

        <footer className="border-t border-border py-3 px-6">
          <p className="text-center text-xs text-muted-foreground">Engriva Admin Panel &copy; {new Date().getFullYear()}</p>
        </footer>
      </div>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function Admin() {
  useAuth(); // ensures auth context is initialized before auto-login check
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY));
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [verifying, setVerifying] = useState(true);

  const handleLogout = useCallback(async () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      await fetch(`${API}/admin/logout`, { method: "POST", headers: { Authorization: `Bearer ${stored}` } }).catch(() => {});
    }
    localStorage.removeItem(STORAGE_KEY);
    setToken(null); setAdminEmail("");
  }, []);

  const doLogin = useCallback((t: string, e: string) => {
    localStorage.setItem(STORAGE_KEY, t);
    setToken(t);
    setAdminEmail(e);
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored) {
      // Verify existing admin session
      fetch(`${API}/admin/verify`, { headers: { Authorization: `Bearer ${stored}` } })
        .then(r => r.json() as Promise<{ valid?: boolean; email?: string }>)
        .then(d => {
          if (d.valid && d.email) { setAdminEmail(d.email); }
          else {
            localStorage.removeItem(STORAGE_KEY);
            setToken(null);
            tryAutoLogin();
          }
        })
        .catch(() => { localStorage.removeItem(STORAGE_KEY); setToken(null); tryAutoLogin(); })
        .finally(() => setVerifying(false));
      return;
    }

    tryAutoLogin();

    function tryAutoLogin() {
      const userToken = getAuthToken();
      if (!userToken) { setVerifying(false); return; }
      fetch(`${API}/admin/auth-from-user`, {
        method: "POST",
        headers: { Authorization: `Bearer ${userToken}` },
      })
        .then(r => r.ok ? r.json() as Promise<{ token: string; email: string }> : Promise.reject())
        .then(d => { doLogin(d.token, d.email); })
        .catch(() => {})
        .finally(() => setVerifying(false));
    }
  }, [doLogin]);

  if (verifying) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Loading admin panel…</p>
        </div>
      </div>
    );
  }

  if (!token || !adminEmail) {
    return <AdminLogin onLogin={doLogin} />;
  }

  return <AdminDashboard token={token} adminEmail={adminEmail} onLogout={() => void handleLogout()} />;
}
