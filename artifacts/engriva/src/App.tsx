import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, useClerk } from "@clerk/react";
import SignUpCustom from "@/pages/sign-up-custom";
import ForgotPassword from "@/pages/forgot-password";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { Switch, Route, useLocation, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Admin from "@/pages/admin";
import { Layout } from "@/components/layout";
import { ThemeProvider } from "@/components/theme-provider";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

const PRIMARY = "hsl(14, 74%, 53%)";
const PRIMARY_DARK = "hsl(14, 74%, 44%)";
const FG = "hsl(20, 50%, 10%)";
const MUTED_FG = "hsl(20, 10%, 40%)";
const BG = "hsl(40, 33%, 98%)";
const CARD_BG = "#ffffff";
const INPUT_BG = "#ffffff";
const BORDER = "hsl(30, 20%, 82%)";
const DANGER = "hsl(0, 84%, 60%)";

const clerkAppearance = {
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
    socialButtonsPlacement: "top" as const,
    socialButtonsVariant: "blockButton" as const,
  },
  variables: {
    colorPrimary: PRIMARY,
    colorForeground: FG,
    colorMutedForeground: MUTED_FG,
    colorDanger: DANGER,
    colorBackground: BG,
    colorInput: BORDER,
    colorInputForeground: FG,
    colorNeutral: BORDER,
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: { width: "100%", display: "flex", justifyContent: "center" },
    cardBox: {
      background: CARD_BG,
      borderRadius: "1.25rem",
      width: "440px",
      maxWidth: "100%",
      overflow: "hidden",
      boxShadow: "0 8px 32px rgba(0,0,0,0.10), 0 1.5px 4px rgba(0,0,0,0.04)",
      border: `1px solid ${BORDER}`,
    },
    card: { boxShadow: "none", border: "none", background: "transparent", borderRadius: 0 },
    footer: { boxShadow: "none", border: "none", background: "transparent" },
    headerTitle: { color: FG, fontFamily: "'Fraunces', serif", fontWeight: "700" },
    headerSubtitle: { color: MUTED_FG },
    socialButtonsBlockButtonText: { color: FG, fontWeight: "500" },
    formFieldLabel: { color: FG, fontWeight: "500", fontSize: "0.875rem" },
    footerActionLink: { color: PRIMARY, fontWeight: "500" },
    footerActionText: { color: MUTED_FG },
    dividerText: { color: MUTED_FG, fontSize: "0.75rem" },
    identityPreviewEditButton: { color: PRIMARY },
    formFieldSuccessText: { color: "#16a34a" },
    alertText: { color: FG },
    logoBox: { height: "56px", display: "flex", alignItems: "center", justifyContent: "center" },
    logoImage: { height: "40px", width: "auto" },
    socialButtonsBlockButton: {
      border: `1px solid ${BORDER}`,
      background: INPUT_BG,
      color: FG,
    },
    formButtonPrimary: {
      background: PRIMARY,
      color: "#ffffff",
      fontWeight: "500",
    },
    formFieldInput: {
      background: INPUT_BG,
      border: `1px solid ${BORDER}`,
      color: FG,
    },
    footerAction: { background: "transparent" },
    dividerLine: { background: BORDER },
    alert: { borderColor: DANGER },
    otpCodeFieldInput: { background: INPUT_BG, border: `1px solid ${BORDER}` },
  },
};

function SignInPage() {
  return (
    <div className="relative min-h-[100dvh] flex items-center justify-center bg-background px-4 py-12 overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-accent blur-[100px] pointer-events-none" />
      <div className="relative z-10 w-full">
        <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
      </div>
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="relative min-h-[100dvh] flex items-center justify-center bg-background px-4 py-12 overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-accent blur-[100px] pointer-events-none" />
      <div className="relative z-10 w-full">
        <SignUpCustom />
      </div>
    </div>
  );
}

function ForgotPasswordPage() {
  return (
    <div className="relative min-h-[100dvh] flex items-center justify-center bg-background px-4 py-12 overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-accent blur-[100px] pointer-events-none" />
      <div className="relative z-10 w-full">
        <ForgotPassword />
      </div>
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClientInstance = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClientInstance.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClientInstance]);

  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Layout>
          <Home />
        </Layout>
      </Route>
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/forgot-password" component={ForgotPasswordPage} />
      <Route path="/login">
        {() => {
          window.location.replace(`${basePath}/sign-in`);
          return null;
        }}
      </Route>
      <Route path="/admin">
        <Admin />
      </Route>
      <Route>
        <Layout>
          <NotFound />
        </Layout>
      </Route>
    </Switch>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to your Engriva account",
          },
        },
        signUp: {
          start: {
            title: "Join Engriva",
            subtitle: "Create your account to get started",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <WouterRouter base={basePath}>
        <ClerkProviderWithRoutes />
      </WouterRouter>
    </ThemeProvider>
  );
}

export default App;
