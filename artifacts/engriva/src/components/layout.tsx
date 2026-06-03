import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Menu, ShoppingBag, Bell, User, Moon, Sun, X, LogOut, LayoutDashboard } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useGetCart } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { SiFacebook, SiInstagram, SiYoutube, SiWhatsapp } from "react-icons/si";
import { useAuth } from "@/contexts/auth-context";

const ADMIN_EMAIL = "engrivaofficial@gmail.com";

export function Layout({ children }: { children: React.ReactNode }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  
  const { data: cartItems } = useGetCart();
  const cartCount = cartItems?.reduce((acc, item) => acc + item.quantity, 0) || 0;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "Order", href: "/order" },
    { name: "Customisation", href: "/customisation" },
    { name: "Category", href: "/category" },
    { name: "Offers", href: "/offers" },
    { name: "Rewards", href: "/rewards" },
  ];

  async function handleSignOut() {
    setShowUserMenu(false);
    await logout();
    setLocation("/");
  }

  const isAdmin = user?.email === ADMIN_EMAIL;

  const displayInitial = user
    ? (user.name?.charAt(0) ?? user.email.charAt(0)).toUpperCase()
    : "U";

  return (
    <div className="min-h-screen flex flex-col">
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? "bg-background/80 backdrop-blur-md shadow-sm"
            : "bg-background"
        }`}
      >
        <div className="container mx-auto px-4 h-24 flex items-center justify-between">
          <div className="flex items-center">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 -ml-2 text-foreground hover:text-primary transition-colors md:hidden"
              data-testid="button-mobile-menu"
            >
              <Menu className="w-6 h-6" />
            </button>
            
            <nav className="hidden md:flex items-center gap-6">
              {navLinks.slice(0, 3).map((link) => (
                <Link key={link.name} href={link.href} className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                  {link.name}
                </Link>
              ))}
              {isAdmin && (
                <Link href="/admin" className="flex items-center gap-1.5 text-sm font-semibold text-primary border border-primary/30 bg-primary/8 hover:bg-primary hover:text-primary-foreground transition-all px-3 py-1.5 rounded-lg">
                  <LayoutDashboard className="w-3.5 h-3.5" /> Admin
                </Link>
              )}
            </nav>
          </div>

          <Link href="/" className="absolute left-1/2 -translate-x-1/2">
            <img src="/logo-transparent.png" alt="Engriva" className="h-24 w-auto object-contain" style={{ filter: "brightness(0.55) sepia(1) saturate(3) hue-rotate(5deg)" }} />
          </Link>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 text-foreground hover:text-primary transition-colors hidden sm:block"
              data-testid="button-theme-toggle"
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            
            <button className="p-2 text-foreground hover:text-primary transition-colors hidden sm:block">
              <Bell className="w-5 h-5" />
            </button>
            
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu((v) => !v)}
                  className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold text-sm hover:opacity-90 transition-opacity"
                  title={user.name ?? user.email}
                >
                  {displayInitial}
                </button>
                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-52 bg-card border border-border rounded-xl shadow-lg py-2 z-50">
                    <div className="px-4 py-2 border-b border-border">
                      <p className="font-medium text-sm truncate">{user.name ?? "Account"}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setShowUserMenu(false)}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary hover:bg-secondary transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4" /> Admin Panel
                      </Link>
                    )}
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-secondary transition-colors"
                    >
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/sign-in" className="p-2 text-foreground hover:text-primary transition-colors">
                <User className="w-5 h-5" />
              </Link>
            )}
            
            <button className="p-2 text-foreground hover:text-primary transition-colors relative" data-testid="button-cart">
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 rounded-full bg-primary text-primary-foreground text-xs font-bold border-2 border-background">
                  {cartCount}
                </Badge>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[60] bg-background/80 backdrop-blur-sm md:hidden">
          <div className="fixed inset-y-0 left-0 w-[280px] bg-card border-r border-border p-6 shadow-xl flex flex-col animate-in slide-in-from-left">
            <div className="flex items-center justify-between mb-8">
              <img src="/logo-transparent.png" alt="Engriva" className="h-14 w-auto object-contain" style={{ filter: "drop-shadow(0 0 1px rgba(0,0,0,0.15))" }} />
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 text-foreground hover:text-primary transition-colors"
                data-testid="button-close-menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <nav className="flex flex-col gap-4">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="text-lg font-medium text-foreground hover:text-primary transition-colors"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {link.name}
                </Link>
              ))}
            </nav>

            {user ? (
              <div className="mt-6 pt-6 border-t border-border">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold text-sm">
                    {displayInitial}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{user.name ?? "Account"}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                </div>
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2 text-sm font-semibold text-primary hover:opacity-80 transition-opacity"
                  >
                    <LayoutDashboard className="w-4 h-4" /> Admin Panel
                  </Link>
                )}
                <button
                  onClick={() => { setIsMobileMenuOpen(false); void handleSignOut(); }}
                  className="w-full flex items-center gap-2 text-sm text-foreground hover:text-primary transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            ) : (
              <div className="mt-6 pt-6 border-t border-border flex flex-col gap-2">
                <Link href="/sign-in" className="text-sm font-medium text-foreground hover:text-primary transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                  Sign In
                </Link>
                <Link href="/sign-up" className="text-sm font-medium text-primary" onClick={() => setIsMobileMenuOpen(false)}>
                  Create Account
                </Link>
              </div>
            )}
            
            <div className="mt-auto pt-8 border-t border-border flex items-center justify-between">
              <span className="font-medium">Theme</span>
              <button
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="p-2 bg-secondary rounded-full text-foreground"
              >
                {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 pt-24">
        {children}
      </main>

      <footer className="bg-secondary/50 pt-16 pb-8 border-t border-border mt-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
            <div className="space-y-4">
              <img src="/logo-transparent.png" alt="Engriva" className="h-14 w-auto object-contain" style={{ filter: "drop-shadow(0 0 1px rgba(0,0,0,0.15))" }} />
              <p className="text-muted-foreground leading-relaxed text-sm">
                At Engriva, we focus on delivering quality products with excellent customer experience, secure service, and affordable pricing to help customers get the best value.
              </p>
            </div>
            
            <div>
              <h4 className="font-bold text-lg mb-4">Shop</h4>
              <ul className="space-y-2">
                {["Wall craft", "Ceiling lights", "Toys", "Jewellery", "Keychain", "Table decor", "Premium art", "Customise art"].map((item) => (
                  <li key={item}>
                    <Link href={`/category/${item.toLowerCase().replace(" ", "-")}`} className="text-muted-foreground hover:text-primary transition-colors text-sm">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold text-lg mb-4">Support</h4>
              <ul className="space-y-2">
                {["Terms and Conditions", "Privacy Policy", "Contact Us", "FAQ"].map((item) => (
                  <li key={item}>
                    <Link href={`/support/${item.toLowerCase().replace(/ /g, "-")}`} className="text-muted-foreground hover:text-primary transition-colors text-sm">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold text-lg mb-4">Follow Us</h4>
              <div className="flex gap-4">
                <a href="#" className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-foreground hover:bg-primary hover:text-primary-foreground transition-all shadow-sm">
                  <SiFacebook className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-foreground hover:bg-primary hover:text-primary-foreground transition-all shadow-sm">
                  <SiInstagram className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-foreground hover:bg-primary hover:text-primary-foreground transition-all shadow-sm">
                  <SiYoutube className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-foreground hover:bg-primary hover:text-primary-foreground transition-all shadow-sm">
                  <SiWhatsapp className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
          
          <div className="pt-8 border-t border-border/50 text-center text-sm text-muted-foreground">
            <p>&copy; {new Date().getFullYear()} Engriva. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
