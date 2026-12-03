import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PageLoader } from '@/components/ui/PageLoader';
import { AuthProvider } from '@/context/AuthProvider';
import { LogoutProvider } from '@/context/LogoutProvider';
import { ThemeProvider } from '@/context/ThemeProvider';
import { ToastProvider } from '@/context/ToastProvider';
import { AdminGate, GuestOnly } from './AdminGate';
import { AdminLayout } from './AdminLayout';
import LoginPage from './pages/LoginPage';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const UniversitiesPage = lazy(() => import('./pages/UniversitiesPage'));
const UniversityEditPage = lazy(() => import('./pages/UniversityEditPage'));
const CountriesPage = lazy(() => import('./pages/CountriesPage'));
const FieldsPage = lazy(() => import('./pages/FieldsPage'));
const UsersPage = lazy(() => import('./pages/UsersPage'));
const SyncPage = lazy(() => import('./pages/SyncPage'));

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30 * 1000, retry: 1, refetchOnWindowFocus: false } },
});

export function AdminApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MotionConfig reducedMotion="user">
              <BrowserRouter>
                <LogoutProvider redirectTo="/login">
                  <ErrorBoundary>
                    <Suspense fallback={<PageLoader />}>
                      <Routes>
                        <Route element={<GuestOnly />}>
                          <Route path="login" element={<LoginPage />} />
                        </Route>
                        <Route element={<AdminGate />}>
                          <Route element={<AdminLayout />}>
                            <Route index element={<DashboardPage />} />
                            <Route path="universities" element={<UniversitiesPage />} />
                            <Route path="universities/new" element={<UniversityEditPage />} />
                            <Route path="universities/:id" element={<UniversityEditPage />} />
                            <Route path="countries" element={<CountriesPage />} />
                            <Route path="fields" element={<FieldsPage />} />
                            <Route path="users" element={<UsersPage />} />
                            <Route path="sync" element={<SyncPage />} />
                            <Route path="*" element={<Navigate to="/" replace />} />
                          </Route>
                        </Route>
                      </Routes>
                    </Suspense>
                  </ErrorBoundary>
                </LogoutProvider>
              </BrowserRouter>
            </MotionConfig>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
