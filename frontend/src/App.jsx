import React, { lazy, Suspense, useLayoutEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import ToastRegion from './components/ToastRegion';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';

// Direct-import high-traffic core routes for instantaneous first-load & transitions
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import StudentDashboard from './pages/StudentDashboard';
import RecruiterDashboard from './pages/RecruiterDashboard';

// Lazy-load standalone, secondary full-screen pages
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const JobDetailsPage = lazy(() => import('./pages/JobDetailsPage'));
const StudentProfilePage = lazy(() => import('./pages/StudentProfilePage'));
const EditPortfolioPage = lazy(() => import('./pages/EditPortfolioPage'));
const CompanyProfilePage = lazy(() => import('./pages/CompanyProfilePage'));
const RecentlyViewedJobsPage = lazy(() => import('./pages/RecentlyViewedJobsPage'));

function PageLoader() {
  return <main className="app-page-loader" role="status" aria-live="polite">Loading Kairos…</main>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
        <HashRouter>
          <ScrollToTop />
          <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRole="Student">
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/constellation"
              element={
                <ProtectedRoute allowedRole="Student">
                  <Navigate to="/student?tab=constellation" replace />
                </ProtectedRoute>
              }
            />
            <Route path="/jobs/:jobId" element={<ProtectedRoute allowedRole="Student"><JobDetailsPage /></ProtectedRoute>} />
            <Route path="/recently-viewed" element={<ProtectedRoute allowedRole="Student"><RecentlyViewedJobsPage /></ProtectedRoute>} />
            <Route path="/companies/:recruiterId" element={<ProtectedRoute allowedRole="Student"><CompanyProfilePage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute allowedRole="Student"><StudentProfilePage ownProfile /></ProtectedRoute>} />
            <Route path="/portfolio/edit" element={<ProtectedRoute allowedRole="Student"><EditPortfolioPage /></ProtectedRoute>} />
            <Route path="/students/:studentId" element={<ProtectedRoute><StudentProfilePage /></ProtectedRoute>} />

            <Route
              path="/recruiter"
              element={
                <ProtectedRoute allowedRole="Recruiter">
                  <RecruiterDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </Suspense>
          <ToastRegion />
        </HashRouter>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
