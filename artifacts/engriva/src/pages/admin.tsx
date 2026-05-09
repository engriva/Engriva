import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import {
  useGetStoreSummary,
  useListProducts,
  useListCategories,
  useListOffers,
  useListReviews,
  useGetCart,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
  LayoutDashboard,
  Package,
  Tag,
  Ticket,
  Star,
  ShoppingCart,
  ChevronLeft,
  ImageOff,
  IndianRupee,
  Users,
  Store,
  Percent,
  Lock,
  LogOut,
  Eye,
  EyeOff,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});
type LoginForm = z.infer<typeof loginSchema>;

function AdminLogin({ onLogin }: { onLogin: (token: string, email: string) => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { theme, setTheme } = useTheme();

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginForm) => {
    setError(null);
    try {
      const res = await fetch(`${BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: values.email, password: values.password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed");
        return;
      }
      onLogin(data.token, data.email);
    } catch {
      setError("Network error. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <button
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="absolute top-4 right-4 p-2 text-muted-foreground hover:text-primary transition-colors"
        data-testid="button-login-theme-toggle"
      >
        {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-sm space-y-8">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Lock className="w-7 h-7 text-primary" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-primary">Engriva</h1>
          <p className="text-muted-foreground text-sm">Sign in to access the admin dashboard</p>
          <Badge variant="outline" className="font-mono text-xs">Admin Panel</Badge>
        </div>

        <Card className="border border-border shadow-sm">
          <CardContent className="pt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="admin@example.com"
                          data-testid="input-admin-email"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            data-testid="input-admin-password"
                            {...field}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {error && (
                  <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg" data-testid="text-login-error">
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  disabled={form.formState.isSubmitting}
                  data-testid="button-admin-login"
                >
                  {form.formState.isSubmitting ? "Signing in…" : "Sign In"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          <Link href="/" className="hover:text-primary transition-colors">← Back to Engriva store</Link>
        </p>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  isLoading,
}: {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  isLoading?: boolean;
}) {
  return (
    <Card className="border border-border bg-card">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground font-medium">{title}</p>
            {isLoading ? (
              <Skeleton className="h-8 w-16 mt-1" />
            ) : (
              <p className="text-3xl font-bold text-foreground mt-1">{value}</p>
            )}
          </div>
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${i <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`}
        />
      ))}
    </div>
  );
}

function ProductsTab() {
  const { data: products, isLoading } = useListProducts();
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{products?.length ?? 0} products in store</p>
      {isLoading
        ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
        : products?.map((product) => (
            <div
              key={product.id}
              data-testid={`admin-product-${product.id}`}
              className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:bg-secondary/30 transition-colors"
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-secondary flex-shrink-0">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <ImageOff className="w-5 h-5" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">{product.name}</p>
                <p className="text-xs text-muted-foreground truncate">{product.description ?? "No description"}</p>
              </div>
              <div className="text-right flex-shrink-0 space-y-1">
                <p className="font-bold text-primary flex items-center gap-0.5 justify-end">
                  <IndianRupee className="w-3.5 h-3.5" />
                  {product.price.toLocaleString("en-IN")}
                </p>
                <div className="flex gap-1 justify-end flex-wrap">
                  {product.comingSoon && <Badge variant="outline" className="text-xs px-1.5 py-0">Coming Soon</Badge>}
                  {product.featured && <Badge className="text-xs px-1.5 py-0 bg-primary/20 text-primary hover:bg-primary/20">Featured</Badge>}
                  {product.badge && <Badge variant="secondary" className="text-xs px-1.5 py-0">{product.badge}</Badge>}
                </div>
              </div>
            </div>
          ))}
    </div>
  );
}

function CategoriesTab() {
  const { data: categories, isLoading } = useListCategories();
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{categories?.length ?? 0} categories</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)
          : categories?.map((cat) => (
              <div
                key={cat.id}
                data-testid={`admin-category-${cat.id}`}
                className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:bg-secondary/30 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Tag className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">{cat.name}</p>
                  <p className="text-xs text-muted-foreground">{cat.productCount} products</p>
                </div>
                <Badge variant="outline" className="ml-auto text-xs">#{cat.id}</Badge>
              </div>
            ))}
      </div>
    </div>
  );
}

function OffersTab() {
  const { data: offers, isLoading } = useListOffers();
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{offers?.length ?? 0} active offers</p>
      {isLoading
        ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
        : offers?.map((offer) => (
            <div
              key={offer.id}
              data-testid={`admin-offer-${offer.id}`}
              className="flex items-start gap-4 p-4 rounded-xl border border-border bg-card hover:bg-secondary/30 transition-colors"
            >
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-secondary flex-shrink-0 relative">
                <img src={offer.imageUrl} alt={offer.title} className="w-full h-full object-cover" />
                <div className="absolute top-1 left-1 bg-primary text-primary-foreground text-[10px] font-bold rounded px-1">
                  {offer.discountPercent}%
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground">{offer.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{offer.description}</p>
                {offer.validUntil && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">Valid until {offer.validUntil}</p>
                )}
              </div>
              <Badge className="flex-shrink-0 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 hover:bg-green-100 flex items-center gap-1">
                <Percent className="w-3 h-3" />
                {offer.discountPercent}% OFF
              </Badge>
            </div>
          ))}
    </div>
  );
}

function ReviewsTab() {
  const { data: reviews, isLoading } = useListReviews();
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{reviews?.length ?? 0} customer reviews</p>
      {isLoading
        ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
        : reviews?.map((review) => (
            <div
              key={review.id}
              data-testid={`admin-review-${review.id}`}
              className="p-4 rounded-xl border border-border bg-card hover:bg-secondary/30 transition-colors"
            >
              <div className="flex items-start gap-3">
                <img
                  src={review.avatarUrl}
                  alt={review.customerName}
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-foreground">{review.customerName}</p>
                    <StarRating rating={review.rating} />
                    <Badge variant="outline" className="text-xs ml-auto">{review.city}, {review.state}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{review.reviewText}</p>
                </div>
              </div>
            </div>
          ))}
    </div>
  );
}

function CartTab() {
  const { data: cartItems, isLoading } = useGetCart();
  const total = cartItems?.reduce((sum, item) => sum + item.price * item.quantity, 0) ?? 0;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{cartItems?.length ?? 0} item(s) in active cart</p>
        {(cartItems?.length ?? 0) > 0 && (
          <p className="text-sm font-semibold text-primary flex items-center gap-0.5">
            Cart total: <IndianRupee className="w-3.5 h-3.5" />{total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
        )}
      </div>
      {isLoading ? (
        Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
      ) : cartItems?.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground">
          <ShoppingCart className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Cart is currently empty</p>
        </div>
      ) : (
        cartItems?.map((item) => (
          <div
            key={item.id}
            data-testid={`admin-cart-${item.id}`}
            className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card"
          >
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-secondary flex-shrink-0">
              <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{item.productName}</p>
              <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
            </div>
            <p className="font-bold text-primary flex items-center gap-0.5 flex-shrink-0">
              <IndianRupee className="w-3.5 h-3.5" />
              {(item.price * item.quantity).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </p>
          </div>
        ))
      )}
    </div>
  );
}

function OverviewProductsList() {
  const { data: products, isLoading } = useListProducts();
  if (isLoading) return <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>;
  return (
    <div className="space-y-2">
      {products?.slice(0, 5).map((p) => (
        <div key={p.id} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
          <p className="text-sm text-foreground truncate flex-1">{p.name}</p>
          <p className="text-sm font-semibold text-primary ml-4 flex items-center gap-0.5 flex-shrink-0">
            <IndianRupee className="w-3 h-3" />{p.price.toLocaleString("en-IN")}
          </p>
        </div>
      ))}
    </div>
  );
}

function OverviewReviewsList() {
  const { data: reviews, isLoading } = useListReviews();
  if (isLoading) return <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>;
  return (
    <div className="space-y-3">
      {reviews?.map((r) => (
        <div key={r.id} className="flex items-start gap-2.5 border-b border-border/50 pb-3 last:border-0 last:pb-0">
          <img src={r.avatarUrl} alt={r.customerName} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-medium text-foreground truncate">{r.customerName}</p>
              <StarRating rating={r.rating} />
            </div>
            <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{r.reviewText}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

const STORAGE_KEY = "engriva_admin_token";

function AdminDashboard({ adminEmail, onLogout }: { adminEmail: string; onLogout: () => void }) {
  const { data: summary, isLoading: isSummaryLoading } = useGetStoreSummary();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("overview");

  const tabs = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "products", label: "Products", icon: <Package className="w-4 h-4" /> },
    { id: "categories", label: "Categories", icon: <Tag className="w-4 h-4" /> },
    { id: "offers", label: "Offers", icon: <Ticket className="w-4 h-4" /> },
    { id: "reviews", label: "Reviews", icon: <Star className="w-4 h-4" /> },
    { id: "cart", label: "Cart", icon: <ShoppingCart className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors flex-shrink-0" data-testid="link-back-to-store">
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back to Store</span>
            </Link>
            <span className="text-border hidden sm:inline">|</span>
            <div className="flex items-center gap-2 min-w-0">
              <Store className="w-5 h-5 text-primary flex-shrink-0" />
              <span className="font-serif font-bold text-primary text-lg flex-shrink-0">Engriva</span>
              <Badge variant="outline" className="text-xs font-mono flex-shrink-0">Admin</Badge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground hidden md:block truncate max-w-[180px]">{adminEmail}</span>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 text-muted-foreground hover:text-primary transition-colors"
              data-testid="button-admin-theme-toggle"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Button variant="ghost" size="sm" onClick={onLogout} data-testid="button-admin-logout" className="flex items-center gap-1.5 text-muted-foreground hover:text-destructive">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 flex-1">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Store Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Read-only view of all store data</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex flex-wrap h-auto gap-1 bg-secondary/50 p-1 rounded-xl mb-8">
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                data-testid={`admin-tab-${tab.id}`}
                className="flex items-center gap-1.5 text-sm rounded-lg data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm"
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Total Products" value={summary?.totalProducts ?? 0} icon={<Package className="w-5 h-5" />} isLoading={isSummaryLoading} />
              <StatCard title="Categories" value={summary?.totalCategories ?? 0} icon={<Tag className="w-5 h-5" />} isLoading={isSummaryLoading} />
              <StatCard title="Active Offers" value={summary?.activeOffers ?? 0} icon={<Ticket className="w-5 h-5" />} isLoading={isSummaryLoading} />
              <StatCard title="Happy Customers" value={summary ? `${(summary.happyCustomers / 1000).toFixed(1)}k` : 0} icon={<Users className="w-5 h-5" />} isLoading={isSummaryLoading} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Package className="w-4 h-4 text-primary" /> Recent Products
                  </CardTitle>
                </CardHeader>
                <CardContent><OverviewProductsList /></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Star className="w-4 h-4 text-primary" /> Recent Reviews
                  </CardTitle>
                </CardHeader>
                <CardContent><OverviewReviewsList /></CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="products"><ProductsTab /></TabsContent>
          <TabsContent value="categories"><CategoriesTab /></TabsContent>
          <TabsContent value="offers"><OffersTab /></TabsContent>
          <TabsContent value="reviews"><ReviewsTab /></TabsContent>
          <TabsContent value="cart"><CartTab /></TabsContent>
        </Tabs>
      </div>

      <footer className="border-t border-border py-4 mt-8">
        <p className="text-center text-xs text-muted-foreground">
          Engriva Admin &mdash; Read-only view &mdash; &copy; {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
}

export default function Admin() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY));
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [verifying, setVerifying] = useState(!!token);

  const handleLogout = useCallback(async () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      await fetch(`${BASE}/api/admin/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${stored}` },
      }).catch(() => {});
    }
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
    setAdminEmail("");
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      setVerifying(false);
      return;
    }
    fetch(`${BASE}/api/admin/verify`, {
      headers: { Authorization: `Bearer ${stored}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.valid) {
          setToken(stored);
          setAdminEmail(data.email ?? "");
        } else {
          localStorage.removeItem(STORAGE_KEY);
          setToken(null);
        }
      })
      .catch(() => {
        localStorage.removeItem(STORAGE_KEY);
        setToken(null);
      })
      .finally(() => setVerifying(false));
  }, []);

  const handleLogin = useCallback((newToken: string, email: string) => {
    localStorage.setItem(STORAGE_KEY, newToken);
    setToken(newToken);
    setAdminEmail(email);
  }, []);

  if (verifying) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Verifying session…</p>
        </div>
      </div>
    );
  }

  if (!token) {
    return <AdminLogin onLogin={handleLogin} />;
  }

  return <AdminDashboard adminEmail={adminEmail} onLogout={handleLogout} />;
}
