import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { ThemeProvider } from "@/components/theme-provider";
import { useUser } from "@/hooks/use-user";
import AuthPage from "@/pages/auth";
import { ErrorBoundary } from "@/components/error-boundary";

// Pages
import Dashboard from "./pages/dashboard";
import Projects from "./pages/projects";
import ProjectDetail from "./pages/project-detail";
import Notes from "./pages/notes";
import SOPs from "./pages/sops";
import Emails from "./pages/emails";
import Settings from "./pages/settings";
import Assistant from "./pages/assistant";
import Teams from "./pages/teams";

function Router() {
  const { isAuthenticated, isLoading } = useUser();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <Switch>
      <Route path="/" component={Dashboard}/>
      <Route path="/projects" component={Projects}/>
      <Route path="/projects/:id" component={ProjectDetail}/>
      <Route path="/notes" component={Notes}/>
      <Route path="/sops" component={SOPs}/>
      <Route path="/assistant" component={Assistant}/>
      <Route path="/emails" component={Emails}/>
      <Route path="/teams" component={Teams}/>
      <Route path="/settings" component={Settings}/>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Toaster />
            <ErrorBoundary>
              <Router />
            </ErrorBoundary>
          </TooltipProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
