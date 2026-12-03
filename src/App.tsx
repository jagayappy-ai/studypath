import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from '@/context/ThemeProvider';
import { AuthProvider } from '@/context/AuthProvider';
import { CollectionsProvider } from '@/context/CollectionsProvider';
import { ToastProvider } from '@/context/ToastProvider';
import { AuthLayout } from '@/layouts/AuthLayout';
import { MainLayout } from '@/layouts/MainLayout';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { PageLoader } from '@/components/ui/PageLoader';
import HomePage from '@/pages/HomePage';

const UniversitiesPage = lazy(() => import('@/pages/UniversitiesPage'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const UniversityPage = lazy(() => import('@/pages/UniversityPage'));
const ComparePage = lazy(() => import('@/pages/ComparePage'));
const FavoritesPage = lazy(() => import('@/pages/FavoritesPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const CheckerPage = lazy(() => import('@/pages/CheckerPage'));
const TermsPage = lazy(() => import('@/pages/TermsPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <CollectionsProvider>
            <ToastProvider>
              <MotionConfig reducedMotion="user">
                <BrowserRouter>
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      <Route element={<MainLayout />}>
                        <Route index element={<HomePage />} />
                        <Route
                          path="universities"
                          element={<UniversitiesPage section="foreign" />}
                        />
                        <Route path="uzbekistan" element={<UniversitiesPage section="local" />} />
                        <Route path="search" element={<SearchPage />} />
                        <Route path="university/:id" element={<UniversityPage />} />
                        <Route path="compare" element={<ComparePage />} />
                        <Route path="favorites" element={<FavoritesPage />} />
                        <Route path="about" element={<AboutPage />} />
                        <Route path="checker" element={<CheckerPage />} />
                        <Route path="terms" element={<TermsPage />} />
                        <Route
                          path="profile"
                          element={
                            <RequireAuth>
                              <ProfilePage />
                            </RequireAuth>
                          }
                        />
                        <Route path="*" element={<NotFoundPage />} />
                      </Route>
                      <Route element={<AuthLayout />}>
                        <Route path="login" element={<LoginPage />} />
                        <Route path="register" element={<RegisterPage />} />
                        <Route path="forgot-password" element={<ForgotPasswordPage />} />
                        <Route path="reset-password" element={<ResetPasswordPage />} />
                      </Route>
                    </Routes>
                  </Suspense>
                </BrowserRouter>
              </MotionConfig>
            </ToastProvider>
          </CollectionsProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
