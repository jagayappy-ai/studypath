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
import { AuthGate, GuestOnly, RequireAuth } from '@/components/auth/RouteGuards';
import { LogoutProvider } from '@/context/LogoutProvider';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OfflineBanner } from '@/components/OfflineBanner';
import { UpdateBanner } from '@/components/UpdateBanner';
import { PageLoader } from '@/components/ui/PageLoader';

const HomePage = lazy(() => import('@/pages/HomePage'));
const UniversitiesPage = lazy(() => import('@/pages/UniversitiesPage'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const UniversityPage = lazy(() => import('@/pages/UniversityPage'));
const ComparePage = lazy(() => import('@/pages/ComparePage'));
const FavoritesPage = lazy(() => import('@/pages/FavoritesPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const CheckerPage = lazy(() => import('@/pages/CheckerPage'));
const FieldPage = lazy(() => import('@/pages/FieldPage'));
const TermsPage = lazy(() => import('@/pages/TermsPage'));
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage'));
const WelcomePage = lazy(() => import('@/pages/WelcomePage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'));
const AuthCallbackPage = lazy(() => import('@/pages/auth/AuthCallbackPage'));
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
        <ToastProvider>
          <AuthProvider>
            <CollectionsProvider>
              <MotionConfig reducedMotion="user">
                <BrowserRouter>
                  <LogoutProvider>
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoader />}>
                        <Routes>
                          <Route element={<AuthGate />}>
                            <Route element={<GuestOnly />}>
                              <Route path="welcome" element={<WelcomePage />} />
                              <Route element={<AuthLayout />}>
                                <Route path="login" element={<LoginPage />} />
                                <Route path="register" element={<RegisterPage />} />
                              </Route>
                            </Route>
                            <Route element={<AuthLayout />}>
                              <Route path="forgot-password" element={<ForgotPasswordPage />} />
                              <Route path="reset-password" element={<ResetPasswordPage />} />
                              <Route path="auth/callback" element={<AuthCallbackPage />} />
                            </Route>
                            <Route element={<MainLayout />}>
                              <Route path="terms" element={<TermsPage />} />
                              <Route path="privacy" element={<PrivacyPage />} />
                              <Route element={<RequireAuth />}>
                                <Route index element={<HomePage />} />
                                <Route
                                  path="universities"
                                  element={<UniversitiesPage section="foreign" />}
                                />
                                <Route
                                  path="uzbekistan"
                                  element={<UniversitiesPage section="local" />}
                                />
                                <Route path="search" element={<SearchPage />} />
                                <Route path="university/:id" element={<UniversityPage />} />
                                <Route path="field/:slug" element={<FieldPage />} />
                                <Route path="compare" element={<ComparePage />} />
                                <Route path="favorites" element={<FavoritesPage />} />
                                <Route path="checker" element={<CheckerPage />} />
                                <Route path="about" element={<AboutPage />} />
                                <Route path="profile" element={<ProfilePage />} />
                                <Route path="*" element={<NotFoundPage />} />
                              </Route>
                            </Route>
                          </Route>
                        </Routes>
                      </Suspense>
                    </ErrorBoundary>
                    <OfflineBanner />
                    <UpdateBanner />
                  </LogoutProvider>
                </BrowserRouter>
              </MotionConfig>
            </CollectionsProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
