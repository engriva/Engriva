import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/auth-context";

const PRIMARY = "hsl(14, 74%, 53%)";
const FG = "hsl(20, 50%, 10%)";
const MUTED_FG = "hsl(20, 10%, 40%)";
const BORDER = "hsl(30, 20%, 82%)";
const DANGER = "hsl(0, 84%, 60%)";
const CARD_BG = "#ffffff";
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (r: { credential: string }) => void; auto_select?: boolean }) => void;
          renderButton: (el: HTMLElement, opts: object) => void;
          prompt: () => void;
        };
      };
    };
  }
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "10px 14px", border: `1.5px solid ${BORDER}`,
  borderRadius: "0.625rem", background: "#fff", color: FG, fontSize: "0.9375rem",
  outline: "none", transition: "border-color 0.15s",
  fontFamily: "'Plus Jakarta Sans', sans-serif", boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  display: "block", marginBottom: "6px", fontWeight: "600",
  fontSize: "0.8125rem", color: FG, fontFamily: "'Plus Jakarta Sans', sans-serif",
};

export default function SignIn() {
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);

  const btnPrimary: React.CSSProperties = {
    width: "100%", padding: "11px", background: PRIMARY, color: "#fff",
    border: "none", borderRadius: "0.75rem", fontWeight: "600", fontSize: "0.9375rem",
    cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1,
    transition: "opacity 0.15s", fontFamily: "'Plus Jakarta Sans', sans-serif", letterSpacing: "0.01em",
  };

  // Google One Tap handler
  const handleGoogleCredential = async (response: { credential: string }) => {
    setGoogleLoading(true); setError("");
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential }),
      });
      const data = await res.json() as { token?: string; user?: { id: number; email: string; name: string | null }; error?: string };
      if (!res.ok) { setError(data.error ?? "Google sign-in failed."); return; }
      login(data.token!, data.user!);
      setLocation("/");
    } catch {
      setError("Google sign-in failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const scriptId = "google-gsi-script";
    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://accounts.google.com/gsi/client?hl=en";
      script.async = true;
      script.defer = true;
      script.onload = () => initGoogle();
      document.head.appendChild(script);
    } else if (window.google) {
      initGoogle();
    }
  }, []);

  function initGoogle() {
    if (!window.google || !GOOGLE_CLIENT_ID) return;
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (r) => void handleGoogleCredential(r),
    });
    const el = document.getElementById("google-signin-btn");
    if (el) {
      window.google.accounts.id.renderButton(el, {
        theme: "outline", size: "large", width: "100%", text: "signin_with",
        shape: "rectangular", logo_alignment: "center", locale: "en",
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setNeedsVerify(false); setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json() as { token?: string; user?: { id: number; email: string; name: string | null }; error?: string; code?: string };
      if (!res.ok) {
        if (data.code === "NOT_VERIFIED") { setNeedsVerify(true); setError(data.error ?? "Email not verified."); }
        else setError(data.error ?? "Sign in failed. Please try again.");
        return;
      }
      login(data.token!, data.user!);
      setLocation("/");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ background: CARD_BG, borderRadius: "1.25rem", width: "440px", maxWidth: "calc(100vw - 32px)", boxShadow: "0 8px 32px rgba(0,0,0,0.10), 0 1.5px 4px rgba(0,0,0,0.04)", border: `1px solid ${BORDER}`, overflow: "hidden", margin: "0 auto" }}>
      <div style={{ padding: "32px 36px 28px" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "20px" }}>
          <a href={basePath || "/"}>
            <img src={`${basePath}/logo-transparent.png`} alt="Engriva" style={{ height: "80px", width: "auto", objectFit: "contain", filter: "drop-shadow(0 0 1px rgba(0,0,0,0.2))" }} />
          </a>
        </div>
        <h1 style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: "1.45rem", color: FG, textAlign: "center", margin: "0 0 4px" }}>Welcome back</h1>
        <p style={{ textAlign: "center", color: MUTED_FG, fontSize: "0.9rem", marginBottom: "24px" }}>Sign in to your Engriva account</p>

        {/* Google Sign-In Button */}
        {GOOGLE_CLIENT_ID && (
          <>
            <div id="google-signin-btn" style={{ width: "100%", display: "flex", justifyContent: "center" }} />
            {googleLoading && <p style={{ textAlign: "center", fontSize: "0.85rem", color: MUTED_FG, margin: "8px 0 0" }}>Signing in with Google…</p>}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", margin: "18px 0" }}>
              <div style={{ flex: 1, height: "1px", background: BORDER }} />
              <span style={{ color: MUTED_FG, fontSize: "0.8rem", flexShrink: 0 }}>or continue with email</span>
              <div style={{ flex: 1, height: "1px", background: BORDER }} />
            </div>
          </>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label style={labelStyle}>Email address</label>
            <input style={inputStyle} type="email" autoComplete="email" placeholder="Enter your email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <label style={{ ...labelStyle, marginBottom: 0 }}>Password</label>
              <a href={`${basePath}/forgot-password`} style={{ fontSize: "0.8rem", color: PRIMARY, textDecoration: "none", fontWeight: "500" }}>Forgot password?</a>
            </div>
            <div style={{ position: "relative" }}>
              <input style={{ ...inputStyle, paddingRight: "44px" }} type={showPw ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShowPw(v => !v)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: MUTED_FG, display: "flex", padding: "4px" }}>
                <EyeIcon open={showPw} />
              </button>
            </div>
          </div>

          {error && (
            <div style={{ background: needsVerify ? "#fffbf0" : "#fff5f5", border: `1px solid ${needsVerify ? "hsl(40,80%,60%)" : DANGER}`, borderRadius: "0.5rem", padding: "10px 14px" }}>
              <p style={{ color: needsVerify ? "hsl(30,80%,35%)" : DANGER, fontSize: "0.875rem", margin: "0 0 6px" }}>{error}</p>
              {needsVerify && <a href={`${basePath}/sign-up`} style={{ color: PRIMARY, fontSize: "0.8rem", fontWeight: "600" }}>Go to sign-up to verify →</a>}
            </div>
          )}

          <button type="submit" style={btnPrimary} disabled={loading}>{loading ? "Signing in…" : "Sign In →"}</button>
        </form>
      </div>

      <div style={{ borderTop: `1px solid ${BORDER}`, padding: "16px", textAlign: "center", background: "#fafafa" }}>
        <span style={{ color: MUTED_FG, fontSize: "0.875rem" }}>Don't have an account? </span>
        <a href={`${basePath}/sign-up`} style={{ color: PRIMARY, fontWeight: "600", fontSize: "0.875rem", textDecoration: "none" }}>Create account</a>
      </div>
    </div>
  );
}
