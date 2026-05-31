import { useState, useRef } from "react";
import { useSignIn } from "@clerk/react/legacy";
import { useLocation } from "wouter";

const PRIMARY = "hsl(14, 74%, 53%)";
const FG = "hsl(20, 50%, 10%)";
const MUTED_FG = "hsl(20, 10%, 40%)";
const BORDER = "hsl(30, 20%, 82%)";
const DANGER = "hsl(0, 84%, 60%)";
const SUCCESS = "hsl(142, 71%, 35%)";
const CARD_BG = "#ffffff";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke={PRIMARY} strokeWidth="1.5">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M2 7l10 7 10-7" />
    </svg>
  );
}

type Step = "email" | "code" | "done";

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 14px",
  border: `1.5px solid ${BORDER}`,
  borderRadius: "0.625rem",
  background: "#fff",
  color: FG,
  fontSize: "0.9375rem",
  outline: "none",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  marginBottom: "6px",
  fontWeight: "600",
  fontSize: "0.8125rem",
  color: FG,
  fontFamily: "'Plus Jakarta Sans', sans-serif",
};

const btnPrimaryBase: React.CSSProperties = {
  width: "100%",
  padding: "11px",
  background: PRIMARY,
  color: "#fff",
  border: "none",
  borderRadius: "0.75rem",
  fontWeight: "600",
  fontSize: "0.9375rem",
  cursor: "pointer",
  fontFamily: "'Plus Jakarta Sans', sans-serif",
  letterSpacing: "0.01em",
  transition: "opacity 0.15s",
};

export default function ForgotPassword() {
  const { isLoaded, signIn, setActive } = useSignIn();
  const [, setLocation] = useLocation();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!isLoaded) return;
    setLoading(true);
    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: email,
      });
      setStep("code");
      setTimeout(() => codeRef.current?.focus(), 100);
    } catch (err: unknown) {
      const msg =
        (err as { errors?: { message: string }[] })?.errors?.[0]?.message ??
        "Could not send reset code. Please check your email.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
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
      const result = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code,
        password,
      });
      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        setStep("done");
        setTimeout(() => setLocation("/"), 2000);
      } else {
        setError("Reset incomplete. Please try again.");
      }
    } catch (err: unknown) {
      const msg =
        (err as { errors?: { message: string }[] })?.errors?.[0]?.message ??
        "Invalid code or password. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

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

        {step === "email" && (
          <>
            <h1 style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: "1.45rem", color: FG, textAlign: "center", margin: "0 0 4px" }}>
              Forgot Password?
            </h1>
            <p style={{ textAlign: "center", color: MUTED_FG, fontSize: "0.9rem", marginBottom: "24px" }}>
              Enter your email and we'll send a reset code.
            </p>

            <form onSubmit={handleSendCode} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={labelStyle}>Email address</label>
                <input
                  style={inputStyle}
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              {error && <ErrorBox message={error} />}

              <button type="submit" style={{ ...btnPrimaryBase, opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }} disabled={loading}>
                {loading ? "Sending code…" : "Send Reset Code →"}
              </button>
            </form>
          </>
        )}

        {step === "code" && (
          <>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px" }}>
              <MailIcon />
            </div>
            <h1 style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: "1.45rem", color: FG, textAlign: "center", margin: "0 0 4px" }}>
              Check your email
            </h1>
            <p style={{ textAlign: "center", color: MUTED_FG, fontSize: "0.875rem", marginBottom: "24px", lineHeight: "1.5" }}>
              We sent a 6-digit code to <strong style={{ color: FG }}>{email}</strong>.<br />
              Enter the code and your new password below.
            </p>

            <form onSubmit={handleReset} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={labelStyle}>Verification code</label>
                <input
                  ref={codeRef}
                  style={{ ...inputStyle, letterSpacing: "0.25em", fontSize: "1.25rem", textAlign: "center" }}
                  type="text"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>New Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    style={{ ...inputStyle, paddingRight: "44px" }}
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <ToggleEye show={showPw} onToggle={() => setShowPw((v) => !v)} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Confirm New Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    style={{
                      ...inputStyle,
                      paddingRight: "44px",
                      borderColor: confirmPassword && confirmPassword !== password ? DANGER : BORDER,
                    }}
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <ToggleEye show={showConfirm} onToggle={() => setShowConfirm((v) => !v)} />
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: DANGER }}>Passwords do not match</p>
                )}
              </div>

              {error && <ErrorBox message={error} />}

              <button type="submit" style={{ ...btnPrimaryBase, opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }} disabled={loading}>
                {loading ? "Resetting…" : "Reset Password →"}
              </button>

              <button
                type="button"
                style={{ background: "none", border: "none", color: PRIMARY, cursor: "pointer", fontSize: "0.875rem", fontWeight: "500" }}
                onClick={() => { setStep("email"); setError(""); setCode(""); }}
              >
                ← Try a different email
              </button>
            </form>
          </>
        )}

        {step === "done" && (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "hsl(142,71%,93%)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={SUCCESS} strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h1 style={{ fontFamily: "'Fraunces', serif", fontWeight: 700, fontSize: "1.45rem", color: FG, margin: "0 0 8px" }}>
              Password Reset!
            </h1>
            <p style={{ color: MUTED_FG, fontSize: "0.9rem", marginBottom: "24px" }}>
              Your password has been updated. Redirecting you to the home page…
            </p>
          </div>
        )}
      </div>

      {step !== "done" && (
        <div style={{ borderTop: `1px solid ${BORDER}`, padding: "16px", textAlign: "center", background: "#fafafa" }}>
          <span style={{ color: MUTED_FG, fontSize: "0.875rem" }}>Remember your password? </span>
          <a href={`${basePath}/sign-in`} style={{ color: PRIMARY, fontWeight: "600", fontSize: "0.875rem", textDecoration: "none" }}>
            Sign in
          </a>
        </div>
      )}
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <p style={{ background: "#fff5f5", border: `1px solid ${DANGER}`, borderRadius: "0.5rem", padding: "10px 14px", color: DANGER, fontSize: "0.875rem", margin: 0 }}>
      {message}
    </p>
  );
}

function ToggleEye({ show, onToggle }: { show: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: MUTED_FG, display: "flex", padding: "4px" }}
    >
      <EyeIcon open={show} />
    </button>
  );
}
