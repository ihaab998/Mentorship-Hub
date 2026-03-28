import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout";
import { Loader2 } from "lucide-react";

import Login from "@/pages/login";
import AdminDashboard from "@/pages/admin/dashboard";
import MentorDashboard from "@/pages/mentor/dashboard";
import Mentors from "@/pages/admin/mentors";
import Mentees from "@/pages/admin/mentees";
import Allocations from "@/pages/admin/allocations";
import Interactions from "@/pages/interactions";
import Reports from "@/pages/reports";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, allowedRoles }: { component: React.ComponentType, allowedRoles: string[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="h-screen w-full flex items-center justify-center bg-slate-50"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Redirect to={user.role === 'admin' ? "/admin-dashboard" : "/mentor-dashboard"} />;
  }

  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}

function RootRedirect() {
  const { user, isLoading } = useAuth();
  
  if (isLoading) return null;
  if (!user) return <Redirect to="/login" />;
  
  return <Redirect to={user.role === 'admin' ? "/admin-dashboard" : "/mentor-dashboard"} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={RootRedirect} />
      <Route path="/login" component={Login} />
      
      {/* Admin Routes */}
      <Route path="/admin-dashboard">
        {() => <ProtectedRoute component={AdminDashboard} allowedRoles={['admin']} />}
      </Route>
      <Route path="/mentors">
        {() => <ProtectedRoute component={Mentors} allowedRoles={['admin']} />}
      </Route>
      <Route path="/mentees">
        {() => <ProtectedRoute component={Mentees} allowedRoles={['admin']} />}
      </Route>
      <Route path="/allocations">
        {() => <ProtectedRoute component={Allocations} allowedRoles={['admin']} />}
      </Route>

      {/* Mentor Routes */}
      <Route path="/mentor-dashboard">
        {() => <ProtectedRoute component={MentorDashboard} allowedRoles={['mentor']} />}
      </Route>

      {/* Shared Routes */}
      <Route path="/interactions">
        {() => <ProtectedRoute component={Interactions} allowedRoles={['admin', 'mentor']} />}
      </Route>
      <Route path="/reports">
        {() => <ProtectedRoute component={Reports} allowedRoles={['admin', 'mentor']} />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
