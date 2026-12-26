import { lazy, Suspense } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { InterviewProvider } from './context/InterviewContext';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import GoogleCallbackPage from './pages/GoogleCallbackPage';
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const VerificationPage = lazy(() => import('./pages/VerificationPage'));
const InterviewPage = lazy(() => import('./pages/InterviewPage'));
const FeedbackPage = lazy(() => import('./pages/FeedbackPage'));
const ChatPage = lazy(() => import('./pages/ChatPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div role="status" aria-label="Checking session" className="min-h-screen p-8 bg-slate-950"><div className="h-14 w-full max-w-5xl mx-auto rounded-xl shimmer" /></div>;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  const location = useLocation();

  return (
    <InterviewProvider>
      <Suspense fallback={<div role="status" aria-label="Loading page" className="min-h-screen p-8"><div className="h-14 w-full max-w-5xl mx-auto rounded-xl shimmer" /></div>}>
      <AnimatePresence mode="wait" initial={false}>
      <motion.div key={location.pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
      <Routes location={location}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={loading ? <div role="status" aria-label="Checking session" className="min-h-screen p-8 bg-slate-950"><div className="h-14 w-full max-w-md mx-auto rounded-xl shimmer" /></div> : user ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/verification" element={<ProtectedRoute><VerificationPage /></ProtectedRoute>} />
        <Route path="/interview" element={<ProtectedRoute><InterviewPage /></ProtectedRoute>} />
        <Route path="/feedback" element={<ProtectedRoute><FeedbackPage /></ProtectedRoute>} />
        <Route path="/chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to={user ? "/dashboard" : "/"} replace />} />
      </Routes>
      </motion.div>
      </AnimatePresence>
      </Suspense>
    </InterviewProvider>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
    <Router>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#121d23',
              color: '#f8fafc',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              boxShadow: '0 16px 36px -4px rgba(0, 0, 0, 0.6)',
              borderRadius: '12px',
              fontSize: '13px',
              fontWeight: 500,
              padding: '12px 16px',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#121d23',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#121d23',
              },
            },
          }}
        />
      </AuthProvider>
    </Router>
    </MotionConfig>
  );
}
