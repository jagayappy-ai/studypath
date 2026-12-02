import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from '@/context/ThemeProvider';
import { CollectionsProvider } from '@/context/CollectionsProvider';
import { ToastProvider } from '@/context/ToastProvider';
import { MainLayout } from '@/layouts/MainLayout';
import { PageLoader } from '@/components/ui/PageLoader';
import HomePage from '@/pages/HomePage';

const UniversitiesPage = lazy(() => import('@/pages/UniversitiesPage'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const UniversityPage = lazy(() => import('@/pages/UniversityPage'));
const ComparePage = lazy(() => import('@/pages/ComparePage'));
const FavoritesPage = lazy(() => import('@/pages/FavoritesPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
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
        <CollectionsProvider>
          <ToastProvider>
            <MotionConfig reducedMotion="user">
              <BrowserRouter>
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    <Route element={<MainLayout />}>
                      <Route index element={<HomePage />} />
                      <Route path="universities" element={<UniversitiesPage section="foreign" />} />
                      <Route path="uzbekistan" element={<UniversitiesPage section="local" />} />
                      <Route path="search" element={<SearchPage />} />
                      <Route path="university/:id" element={<UniversityPage />} />
                      <Route path="compare" element={<ComparePage />} />
                      <Route path="favorites" element={<FavoritesPage />} />
                      <Route path="about" element={<AboutPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </MotionConfig>
          </ToastProvider>
        </CollectionsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
