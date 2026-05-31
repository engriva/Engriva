import { useState, useRef } from "react";
import { useSignUp, useSignIn } from "@clerk/react/legacy";
import { useLocation } from "wouter";

const PRIMARY = "hsl(14, 74%, 53%)";
const FG = "hsl(20, 50%, 10%)";
const MUTED_FG = "hsl(20, 10%, 40%)";
const BORDER = "hsl(30, 20%, 82%)";
const DANGER = "hsl(0, 84%, 60%)";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
      <path d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332Z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 6.294C4.672 4.169 6.656 3.58 9 3.58Z" fill="#EA4335"/>
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  );
}

type Step = "form" | "verify";

export default function SignUpCustom() {
  const { isLoaded, signUp, setActive } = useSignUp();
  const { signIn } = useSignIn();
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

  const codeRef = useRef<HTMLInputElement>(null);

  async function handleGoogleSignUp() {
    if (!signIn) return;
    await signIn.authenticateWithRedirect({
      strategy: "oauth_google",
      redirectUrl: `${window.location.origin}${basePath}/sign-in/sso-callback`,
      redirectUrlComplete: `${window.location.origin}${basePath}/`,
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (!isLoaded) return;
    setLoading(true);
    try {
      await signUp.create({ emailAddress: email, password });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setStep("verify");
      setTimeout(() => codeRef.current?.focus(), 100);
    } catch (err: unknown) {
      const msg =
        (err as { errors?: { message: string }[] })?.errors?.[0]?.message ??
        "Something went wrong. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!isLoaded) return;
    setLoading(true);
    try {
      const result = await signUp.attemptEmailAddressVerification({ code });
      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        fetch("/api/email/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "welcome", to: email }),
        }).catch(() => {});
        setLocation("/");
      } else {
        setError("Verification incomplete. Please try again.");
      }
    } catch (err: unknown) {
      const msg =
        (err as { errors?: { message: string }[] })?.errors?.[0]?.message ??
        "Invalid code. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 14px",
    border: `1.5px solid ${BORDER}`,
    borderRadius: "0.625rem",
    background: "#fff",
    color: FG,
    fontSize: "0.9375rem",
    outline: "none",
    transition: "border-color 0.15s",
    fontFamily: "'Plus Jakarta Sans', sans-serif",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    marginBottom: "6px",
    fontWeight: "600",
    fontSize: "0.8125rem",
    color: FG,
    fontFamily: "'Plus Jakarta Sans', sans-serif",
  };

  const btnPrimary: React.CSSProperties = {
    width: "100%",
    padding: "11px",
    background: PRIMARY,
    color: "#fff",
    border: "none",
    borderRadius: "0.75rem",
    fontWeight: "600",
    fontSize: "0.9375rem",
    cursor: loading ? "not-allowed" : "pointer",
    opacity: loading ? 0.7 : 1,
    transition: "opacity 0.15s, background 0.15s",
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    letterSpacing: "0.01em",
  };

  const btnGoogle: React.CSSProperties = {
    width: "100%",
    padding: "10px",
    background: "#fff",
    color: FG,
    border: `1.5px solid ${BORDER}`,
    borderRadius: "0.75rem",
    fontWeight: "500",
    fontSize: "0.9375rem",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    transition: "background 0.15s",
  };

  return (
    <div
      style={{
        background: CARD_BG,
        borderRadius: "1.25rem",
        width: "440px",
        maxWidth: "calc(100vw - 32px)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.10), 0 1.5px 4px rgba(0,0,0,0.04)",
        border: `1px solid ${BORDER}`,
        overflow: "hidden",
        margin: "0 auto",
      }}
    >
      <div style={{ padding: "32px 36px 28px" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "20px" }}>
          <a href={basePath || "/"}>
            <img
              src={`${window.location.origin}${basePath}/logo.svg`}
              alt="Engriva"
              style={{ height: "40px", width: "auto" }}
            />
          </a>
        </div>

        {step === "form" ? (
          <>
            <h1
              style={{
                fontFamily: "'Fraunces', serif",
                fontWeight: 700,
                fontSize: "1.45rem",
                color: FG,
                textAlign: "center",
                margin: "0 0 4px",
              }}
            >
              Join Engriva
            </h1>
            <p style={{ textAlign: "center", color: MUTED_FG, fontSize: "0.9rem", marginBottom: "24px" }}>
              Create your account to get started
            </p>

            <button style={btnGoogle} onClick={handleGoogleSignUp} type="button">
              <GoogleIcon />
              Continue with Google
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: "12px", margin: "20px 0" }}>
              <div style={{ flex: 1, height: "1px", background: BORDER }} />
              <span style={{ fontSize: "0.75rem", color: MUTED_FG }}>or</span>
              <div style={{ flex: 1, height: "1px", background: BORDER }} />
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={labelStyle}>Email address</label>
                <input
                  style={inputStyle}
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    style={{ ...inputStyle, paddingRight: "44px" }}
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: MUTED_FG,
                      display: "flex",
                      padding: "4px",
                    }}
                  >
                    <EyeIcon open={showPw} />
                  </button>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Confirm Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    style={{
                      ...inputStyle,
                      paddingRight: "44px",
                      borderColor:
                        confirmPassword && confirmPassword !== password ? DANGER : BORDER,
                    }}
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: MUTED_FG,
                      display: "flex",
                      padding: "4px",
                    }}
                  >
                    <EyeIcon open={showConfirm} />
                  </button>
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: DANGER }}>
                    Passwords do not match
                  </p>
                )}
              </div>

              {error && (
                <p
                  style={{
                    background: "#fff5f5",
                    border: `1px solid ${DANGER}`,
                    borderRadius: "0.5rem",
                    padding: "10px 14px",
                    color: DANGER,
                    fontSize: "0.875rem",
                    margin: 0,
                  }}
                >
                  {error}
                </p>
              )}

              <button type="submit" style={btnPrimary} disabled={loading}>
                {loading ? "Creating account…" : "Create Account →"}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1
              style={{
                fontFamily: "'Fraunces', serif",
                fontWeight: 700,
                fontSize: "1.45rem",
                color: FG,
                textAlign: "center",
                margin: "0 0 4px",
              }}
            >
              Verify your email
            </h1>
            <p style={{ textAlign: "center", color: MUTED_FG, fontSize: "0.9rem", marginBottom: "24px" }}>
              We sent a 6-digit code to <strong style={{ color: FG }}>{email}</strong>. Enter it below.
            </p>

            <form onSubmit={handleVerify} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={labelStyle}>Verification code</label>
                <input
                  ref={codeRef}
                  style={{
                    ...inputStyle,
                    letterSpacing: "0.25em",
                    fontSize: "1.25rem",
                    textAlign: "center",
                  }}
                  type="text"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </div>

              {error && (
                <p
                  style={{
                    background: "#fff5f5",
                    border: `1px solid ${DANGER}`,
                    borderRadius: "0.5rem",
                    padding: "10px 14px",
                    color: DANGER,
                    fontSize: "0.875rem",
                    margin: 0,
                  }}
                >
                  {error}
                </p>
              )}

              <button type="submit" style={btnPrimary} disabled={loading}>
                {loading ? "Verifying…" : "Verify Email →"}
              </button>

              <button
                type="button"
                style={{ background: "none", border: "none", color: PRIMARY, cursor: "pointer", fontSize: "0.875rem", fontWeight: "500" }}
                onClick={() => { setStep("form"); setError(""); setCode(""); }}
              >
                ← Back
              </button>
            </form>
          </>
        )}
      </div>

      <div
        style={{
          borderTop: `1px solid ${BORDER}`,
          padding: "16px",
          textAlign: "center",
          background: "#fafafa",
        }}
      >
        <span style={{ color: MUTED_FG, fontSize: "0.875rem" }}>Already have an account? </span>
        <a
          href={`${basePath}/sign-in`}
          style={{ color: PRIMARY, fontWeight: "600", fontSize: "0.875rem", textDecoration: "none" }}
        >
          Sign in
        </a>
      </div>
    </div>
  );
}

const CARD_BG = "#ffffff";
