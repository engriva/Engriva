import { Switch, Route, useLocation, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Admin from "@/pages/admin";
import SignIn from "@/pages/sign-in";
import SignUpCustom from "@/pages/sign-up-custom";
import ForgotPassword from "@/pages/forgot-password";
import { Layout } from "@/components/layout";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/contexts/auth-context";

const queryClient = new QueryClient();

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function AuthPageWrapper({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-[100dvh] flex items-center justify-center bg-background px-4 py-12 overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-accent blur-[100px] pointer-events-none" />
      <div className="relative z-10 w-full">
        {children}
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Layout>
          <Home />
        </Layout>
      </Route>
      <Route path="/sign-in">
        <AuthPageWrapper>
          <SignIn />
        </AuthPageWrapper>
      </Route>
      <Route path="/sign-up">
        <AuthPageWrapper>
          <SignUpCustom />
        </AuthPageWrapper>
      </Route>
      <Route path="/forgot-password">
        <AuthPageWrapper>
          <ForgotPassword />
        </AuthPageWrapper>
      </Route>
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

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <WouterRouter base={basePath}>
        <AuthProvider>
          <QueryClientProvider client={queryClient}>
            <TooltipProvider>
              <Router />
              <Toaster />
            </TooltipProvider>
          </QueryClientProvider>
        </AuthProvider>
      </WouterRouter>
    </ThemeProvider>
  );
}

export default App;
