import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "./components/theme-provider";
import { AppProvider } from "./store/app-store";
import NotFound from "@/pages/not-found";

import { Sidebar } from "./components/layout/Sidebar";
import { Header } from "./components/layout/Header";
import { SnippetEditorModal } from "./components/snippets/SnippetEditorModal";

import Dashboard from "./pages/Dashboard";
import AllSnippets from "./pages/AllSnippets";
import SharedSnippet from "./pages/SharedSnippet";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground transition-colors duration-300">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 relative">
          <div className="max-w-7xl mx-auto h-full">
            {children}
          </div>
        </main>
      </div>
      <SnippetEditorModal />
    </div>
  );
}

function Router() {
  const [location] = useLocation();

  // If viewing a shared snippet, render it standalone without the app shell
  if (location.startsWith("/shared/")) {
    return (
      <Switch>
        <Route path="/shared/:token" component={SharedSnippet} />
      </Switch>
    );
  }

  // Otherwise, render inside MainLayout
  return (
    <MainLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/snippets" component={AllSnippets} />
        <Route component={NotFound} />
      </Switch>
    </MainLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark" storageKey="code-vault-theme">
        <AppProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </AppProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
