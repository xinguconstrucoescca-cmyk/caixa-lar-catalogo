import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { PublicLayout } from "@/components/layout/PublicLayout";
import NotFound from "./pages/NotFound";

// Lazy load all page routes to reduce initial bundle size
const Index = lazy(() => import("./pages/Index"));
const PropertyDetails = lazy(() => import("./pages/PropertyDetails"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminProfile = lazy(() => import("./pages/admin/AdminProfile"));
const ResetPassword = lazy(() => import("./pages/admin/ResetPassword"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,      // treat data as fresh for 2 minutes
      gcTime: 1000 * 60 * 10,         // keep in cache for 10 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const PageSpinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Suspense fallback={<PageSpinner />}><Index /></Suspense>} />
              <Route path="/imovel/:id" element={<Suspense fallback={<PageSpinner />}><PropertyDetails /></Suspense>} />
            </Route>

            {/* Admin Routes - Lazy loaded */}
            <Route path="/admin/login" element={<Suspense fallback={<PageSpinner />}><AdminLogin /></Suspense>} />
            <Route path="/admin/reset-password" element={<Suspense fallback={<PageSpinner />}><ResetPassword /></Suspense>} />
            <Route path="/admin" element={<Suspense fallback={<PageSpinner />}><AdminDashboard /></Suspense>} />
            <Route path="/admin/settings" element={<Suspense fallback={<PageSpinner />}><AdminSettings /></Suspense>} />
            <Route path="/admin/profile" element={<Suspense fallback={<PageSpinner />}><AdminProfile /></Suspense>} />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
