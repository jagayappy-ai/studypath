import { lazy, Suspense } from 'react';
import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from '@/context/ThemeProvider';
import { AuthProvider } from '@/context/AuthProvider';
import { CollectionsProvider } from '@/context/CollectionsProvider';
import { ToastProvider } from '@/context/ToastProvider';
import { AuthLayout } from '@/layouts/AuthLayout';
import { MainLayout } from '@/layouts/MainLayout';
import { AuthGate, GuestOnly, RequireAuth } from '@/components/auth/RouteGuards';
import { AccountPrompt, UniversityGate } from '@/components/auth/AccountPrompt';
import { AdminGate } from '@/admin/AdminGate';
import { closeAdminPanel, useAdminPanelPath } from '@/admin/panelMode';
import { useAuth } from '@/context/auth';
import { useIsAdmin } from '@/hooks/useIsAdmin';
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
const ToolsPage = lazy(() => import('@/pages/tools/ToolsPage'));
const GradesPage = lazy(() => import('@/pages/tools/GradesPage'));
const InterviewPage = lazy(() => import('@/pages/tools/InterviewPage'));
const StoryFinderPage = lazy(() => import('@/pages/tools/StoryFinderPage'));
const StorySubmitPage = lazy(() => import('@/pages/tools/StorySubmitPage'));
const AmbassadorsPage = lazy(() => import('@/pages/tools/AmbassadorsPage'));
const ScamCheckPage = lazy(() => import('@/pages/tools/ScamCheckPage'));
const CountdownPage = lazy(() => import('@/pages/tools/CountdownPage'));
const AchievementTranslatorPage = lazy(() => import('@/pages/tools/AchievementTranslatorPage'));
const NextStepsPage = lazy(() => import('@/pages/tools/NextStepsPage'));
const ScholarshipsPage = lazy(() => import('@/pages/tools/ScholarshipsPage'));
const MentorsPage = lazy(() => import('@/pages/tools/MentorsPage'));
const BuddyPage = lazy(() => import('@/pages/tools/BuddyPage'));
const ParentLetterPage = lazy(() => import('@/pages/tools/ParentLetterPage'));
const AdminReviewsPage = lazy(() => import('@/admin/pages/ReviewsPage'));
const AdminToolsContentPage = lazy(() => import('@/admin/pages/ToolsContentPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const AdminLayout = lazy(() =>
  import('@/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminDashboardPage = lazy(() => import('@/admin/pages/DashboardPage'));
const AdminUniversitiesPage = lazy(() => import('@/admin/pages/UniversitiesPage'));
const AdminRoadmapPage = lazy(() => import('@/admin/pages/RoadmapPage'));
const AdminUniversityEditPage = lazy(() => import('@/admin/pages/UniversityEditPage'));
const AdminCountriesPage = lazy(() => import('@/admin/pages/CountriesPage'));
const AdminFieldsPage = lazy(() => import('@/admin/pages/FieldsPage'));
const AdminUsersPage = lazy(() => import('@/admin/pages/UsersPage'));
const AdminSyncPage = lazy(() => import('@/admin/pages/SyncPage'));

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
                <Shell />
              </MotionConfig>
            </CollectionsProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function SiteApp() {
  return (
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
                  {/* Open to everyone; only a university's details need an account. */}
                  <Route index element={<HomePage />} />
                  <Route path="universities" element={<UniversitiesPage section="foreign" />} />
                  <Route path="uzbekistan" element={<UniversitiesPage section="local" />} />
                  <Route path="search" element={<SearchPage />} />
                  <Route path="field/:slug" element={<FieldPage />} />
                  <Route path="checker" element={<CheckerPage />} />
                  <Route path="about" element={<AboutPage />} />
                  <Route path="tools" element={<ToolsPage />} />
                  <Route path="tools/grades" element={<GradesPage />} />
                  <Route path="ambassadors" element={<AmbassadorsPage />} />
                  <Route path="tools/scam" element={<ScamCheckPage />} />
                  <Route path="tools/next" element={<NextStepsPage />} />
                  <Route path="scholarships" element={<ScholarshipsPage />} />
                  <Route path="mentors" element={<MentorsPage />} />
                  <Route path="parents/:id" element={<ParentLetterPage />} />
                  <Route element={<UniversityGate />}>
                    <Route path="university/:id" element={<UniversityPage />} />
                  </Route>
                  <Route element={<RequireAuth />}>
                    <Route path="compare" element={<ComparePage />} />
                    <Route path="favorites" element={<FavoritesPage />} />
                    <Route path="profile" element={<ProfilePage />} />
                    <Route path="tools/interview" element={<InterviewPage />} />
                    <Route path="tools/story" element={<StoryFinderPage />} />
                    <Route path="tools/plan" element={<CountdownPage />} />
                    <Route path="tools/achievement" element={<AchievementTranslatorPage />} />
                    <Route path="tools/buddy" element={<BuddyPage />} />
                    <Route path="stories/new" element={<StorySubmitPage />} />
                  </Route>
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Route>
            </Routes>
          </Suspense>
        </ErrorBoundary>
        <AccountPrompt />
        <OfflineBanner />
        <UpdateBanner />
      </LogoutProvider>
    </BrowserRouter>
  );
}

/** The admin panel: its own in-memory router, so the address bar stays on "/". */
function AdminApp({ path }: { path: string }) {
  return (
    <MemoryRouter initialEntries={[path]}>
      <LogoutProvider>
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="admin" element={<AdminGate />}>
                <Route element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="universities" element={<AdminUniversitiesPage />} />
                  <Route path="universities/new" element={<AdminUniversityEditPage />} />
                  <Route path="universities/:id" element={<AdminUniversityEditPage />} />
                  <Route path="countries" element={<AdminCountriesPage />} />
                  <Route path="fields" element={<AdminFieldsPage />} />
                  <Route path="roadmap" element={<AdminRoadmapPage />} />
                  <Route path="reviews" element={<AdminReviewsPage />} />
                  <Route path="content" element={<AdminToolsContentPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="sync" element={<AdminSyncPage />} />
                  <Route path="*" element={<AdminDashboardPage />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
        <OfflineBanner />
        <UpdateBanner />
      </LogoutProvider>
    </MemoryRouter>
  );
}

/** The site, or the admin panel when the admin has opened it in this tab. */
function Shell(): ReactNode {
  const path = useAdminPanelPath();
  const { status } = useAuth();
  const admin = useIsAdmin();
  const waiting = status === 'loading' || (status === 'authenticated' && admin.isLoading);
  // Signing out (or a non-admin account) closes the panel.
  const closed = !waiting && (status === 'guest' || admin.data !== true);
  useEffect(() => {
    if (path && closed) closeAdminPanel();
  }, [path, closed]);
  if (!path || closed) return <SiteApp />;
  if (waiting) return <PageLoader />;
  return <AdminApp path={path} />;
}
