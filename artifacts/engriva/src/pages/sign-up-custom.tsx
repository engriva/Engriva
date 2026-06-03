import { useState, useRef, useEffect } from "react";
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
          initialize: (config: { client_id: string; callback: (r: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement, opts: object) => void;
        };
      };
    };
  }
}

type Step = "form" | "verify";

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

function ErrorBox({ message }: { message: string }) {
  return (
    <p style={{ background: "#fff5f5", border: `1px solid ${DANGER}`, borderRadius: "0.5rem", padding: "10px 14px", color: DANGER, fontSize: "0.875rem", margin: 0 }}>
      {message}
    </p>
  );
}

export default function SignUpCustom() {
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>("form");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  const btnPrimary: React.CSSProperties = {
    width: "100%", padding: "11px", background: PRIMARY, color: "#fff",
    border: "none", borderRadius: "0.75rem", fontWeight: "600", fontSize: "0.9375rem",
    cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1,
    transition: "opacity 0.15s", fontFamily: "'Plus Jakarta Sans', sans-serif", letterSpacing: "0.01em",
  };

  const handleGoogleCredential = async (response: { credential: string }) => {
    setGoogleLoading(true); setError("");
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential }),
      });
      const data = await res.json() as { token?: string; user?: { id: number; email: string; name: string | null }; error?: string };
      if (!res.ok) { setError(data.error ?? "Google sign-up failed."); return; }
      login(data.token!, data.user!);
      setLocation("/");
    } catch {
      setError("Google sign-up failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || step !== "form") return;
    const scriptId = "google-gsi-script";
    const init = () => {
      if (!window.google || !GOOGLE_CLIENT_ID) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (r) => void handleGoogleCredential(r),
      });
      const el = document.getElementById("google-signup-btn");
      if (el) {
        window.google.accounts.id.renderButton(el, {
          theme: "outline", size: "large", width: "100%", text: "signup_with",
          shape: "rectangular", logo_alignment: "center", locale: "en",
        });
      }
    };
    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://accounts.google.com/gsi/client?hl=en";
      script.async = true; script.defer = true;
      script.onload = init;
      document.head.appendChild(script);
    } else if (window.google) {
      init();
    }
  }, [step]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json() as { status?: string; error?: string };
      if (!res.ok) { setError(data.error ?? "Registration failed. Please try again."); return; }
      setStep("verify");
      setTimeout(() => codeRef.current?.focus(), 100);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json() as { token?: string; user?: { id: number; email: string; name: string | null }; error?: string };
      if (!res.ok || !data.token || !data.user) { setError(data.error ?? "Invalid code. Please try again."); return; }
      login(data.token, data.user);
      setLocation("/");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setError(""); setLoading(true);
    try {
      await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    } catch { /* silent */ } finally { setLoading(false); }
  }

  return (
    <div style={{ background: CARD_BG, borderRadius: "1.25rem", width: "440px", maxWidth: "calc(100vw - 32px)", boxShadow: "0 8px 32px rgba(0,0,0,0.10), 0 1.5px 4px rgba(0,0,0,0.04)", border: `1px solid ${BORDER}`, overflow: "hidden", margin: "0 auto" }}>
      <div style={{ padding: "32px 36px 28px" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "20px" }}>
          <a href={basePath || "/"}>
            <img src={`${basePath}/logo-transparent.png`} alt="Engriva" style={{ height: "80px", width: "auto", objectFit: "contain", filter: "drop-shadow(0 0 1px rgba(0,0,0,0.2))" }} />
          </a>
        </div>

        {step === "form" ? (
          <>
            <h1 style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: "1.45rem", color: FG, textAlign: "center", margin: "0 0 4px" }}>Join Engriva</h1>
            <p style={{ textAlign: "center", color: MUTED_FG, fontSize: "0.9rem", marginBottom: "24px" }}>Create your account to get started</p>

            {/* Google Sign-Up Button */}
            {GOOGLE_CLIENT_ID && (
              <>
                <div id="google-signup-btn" style={{ width: "100%", display: "flex", justifyContent: "center" }} />
                {googleLoading && <p style={{ textAlign: "center", fontSize: "0.85rem", color: MUTED_FG, margin: "8px 0 0" }}>Signing up with Google…</p>}
                <div style={{ display: "flex", alignItems: "center", gap: "12px", margin: "18px 0" }}>
                  <div style={{ flex: 1, height: "1px", background: BORDER }} />
                  <span style={{ color: MUTED_FG, fontSize: "0.8rem", flexShrink: 0 }}>or sign up with email</span>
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
                <label style={labelStyle}>Password</label>
                <div style={{ position: "relative" }}>
                  <input style={{ ...inputStyle, paddingRight: "44px" }} type={showPw ? "text" : "password"} autoComplete="new-password" placeholder="Minimum 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} required />
                  <button type="button" onClick={() => setShowPw(v => !v)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: MUTED_FG, display: "flex", padding: "4px" }}>
                    <EyeIcon open={showPw} />
                  </button>
                </div>
              </div>
              <div>
                <label style={labelStyle}>Confirm Password</label>
                <div style={{ position: "relative" }}>
                  <input style={{ ...inputStyle, paddingRight: "44px", borderColor: confirmPassword && confirmPassword !== password ? DANGER : BORDER }} type={showConfirm ? "text" : "password"} autoComplete="new-password" placeholder="Re-enter your password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                  <button type="button" onClick={() => setShowConfirm(v => !v)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: MUTED_FG, display: "flex", padding: "4px" }}>
                    <EyeIcon open={showConfirm} />
                  </button>
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: DANGER }}>Passwords do not match</p>
                )}
              </div>
              {error && <ErrorBox message={error} />}
              <button type="submit" style={btnPrimary} disabled={loading}>{loading ? "Creating account…" : "Create Account →"}</button>
            </form>
          </>
        ) : (
          <>
            <h1 style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: "1.45rem", color: FG, textAlign: "center", margin: "0 0 4px" }}>Verify your email</h1>
            <p style={{ textAlign: "center", color: MUTED_FG, fontSize: "0.9rem", marginBottom: "24px", lineHeight: "1.6" }}>
              We sent a 6-digit code to <strong style={{ color: FG }}>{email}</strong>.<br />Check your inbox and enter it below.
            </p>
            <form onSubmit={(e) => void handleVerify(e)} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={labelStyle}>Verification code</label>
                <input ref={codeRef} style={{ ...inputStyle, letterSpacing: "0.25em", fontSize: "1.25rem", textAlign: "center" }} type="text" autoComplete="one-time-code" inputMode="numeric" placeholder="000000" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required />
              </div>
              {error && <ErrorBox message={error} />}
              <button type="submit" style={btnPrimary} disabled={loading}>{loading ? "Verifying…" : "Verify Email →"}</button>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button type="button" style={{ background: "none", border: "none", color: MUTED_FG, cursor: "pointer", fontSize: "0.875rem" }} onClick={() => { setStep("form"); setError(""); setCode(""); }}>← Back</button>
                <button type="button" style={{ background: "none", border: "none", color: PRIMARY, cursor: "pointer", fontSize: "0.875rem", fontWeight: "500" }} onClick={() => void handleResendOtp()} disabled={loading}>Resend code</button>
              </div>
            </form>
          </>
        )}
      </div>

      <div style={{ borderTop: `1px solid ${BORDER}`, padding: "16px", textAlign: "center", background: "#fafafa" }}>
        <span style={{ color: MUTED_FG, fontSize: "0.875rem" }}>Already have an account? </span>
        <a href={`${basePath}/sign-in`} style={{ color: PRIMARY, fontWeight: "600", fontSize: "0.875rem", textDecoration: "none" }}>Sign in</a>
      </div>
    </div>
  );
}
