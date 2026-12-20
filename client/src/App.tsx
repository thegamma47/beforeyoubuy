import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/primitives';
import { AppLayout, PublicLayout } from '@/components/layout/Layouts';
import { useAppStore } from '@/store/useAppStore';
import { authApi } from '@/services/api';

// Code-split pages for fast initial load
const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const SimulatorPage = lazy(() => import('./pages/SimulatorPage').then((m) => ({ default: m.SimulatorPage })));
const SimulationDetailPage = lazy(() =>
  import('./pages/SimulationDetailPage').then((m) => ({ default: m.SimulationDetailPage }))
);
const BuyVsRentPage = lazy(() => import('./pages/BuyVsRentPage').then((m) => ({ default: m.BuyVsRentPage })));
const DepreciationToolPage = lazy(() =>
  import('./pages/ToolsPages').then((m) => ({ default: m.DepreciationToolPage }))
);
const ElectricityToolPage = lazy(() =>
  import('./pages/ToolsPages').then((m) => ({ default: m.ElectricityToolPage }))
);
const CostPerUseToolPage = lazy(() =>
  import('./pages/ToolsPages').then((m) => ({ default: m.CostPerUseToolPage }))
);
const MyPurchasesPage = lazy(() =>
  import('./pages/PurchasesPages').then((m) => ({ default: m.MyPurchasesPage }))
);
const PurchaseDetailPage = lazy(() =>
  import('./pages/PurchasesPages').then((m) => ({ default: m.PurchaseDetailPage }))
);
const SharedReportPage = lazy(() =>
  import('./pages/SharedReportPage').then((m) => ({ default: m.SharedReportPage }))
);
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
    </div>
  );
}

function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const { setUser, setAuthChecked } = useAppStore();

  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then(({ user }) => {
        if (active) setUser(user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [setUser, setAuthChecked]);

  return <>{children}</>;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, authChecked } = useAppStore();
  const location = useLocation();

  if (!authChecked) return <PageLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <AppLayout>{children}</AppLayout>;
}

function SmartShell({ children }: { children: React.ReactNode }) {
  const { user } = useAppStore();
  if (user) {
    return <AppLayout>{children}</AppLayout>;
  }
  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">{children}</div>
    </PublicLayout>
  );
}

export default function App() {
  const { theme } = useAppStore();

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter>
          <AuthBootstrap>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public Landing & Auth */}
                <Route
                  path="/"
                  element={
                    <PublicLayout>
                      <LandingPage />
                    </PublicLayout>
                  }
                />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/share/:shareId"
                  element={
                    <PublicLayout>
                      <SharedReportPage />
                    </PublicLayout>
                  }
                />

                {/* Publicly usable calculators (render inside AppLayout when signed in) */}
                <Route
                  path="/simulator"
                  element={
                    <SmartShell>
                      <SimulatorPage />
                    </SmartShell>
                  }
                />
                <Route
                  path="/compare/buy-vs-rent"
                  element={
                    <SmartShell>
                      <BuyVsRentPage />
                    </SmartShell>
                  }
                />
                <Route
                  path="/tools/depreciation"
                  element={
                    <SmartShell>
                      <DepreciationToolPage />
                    </SmartShell>
                  }
                />
                <Route
                  path="/tools/electricity"
                  element={
                    <SmartShell>
                      <ElectricityToolPage />
                    </SmartShell>
                  }
                />
                <Route
                  path="/tools/cost-per-use"
                  element={
                    <SmartShell>
                      <CostPerUseToolPage />
                    </SmartShell>
                  }
                />

                {/* Authenticated Workspace */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/simulations/:id"
                  element={
                    <ProtectedRoute>
                      <SimulationDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-purchases"
                  element={
                    <ProtectedRoute>
                      <MyPurchasesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-purchases/:id"
                  element={
                    <ProtectedRoute>
                      <PurchaseDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
            <Toaster position="bottom-right" theme={theme} richColors closeButton />
          </AuthBootstrap>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
