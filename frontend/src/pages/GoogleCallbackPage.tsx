import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { GOOGLE_OAUTH_STATE_KEY } from '../services/supabase';

export default function GoogleCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completeGoogleLogin } = useAuth();
  const [error, setError] = useState('');
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return; // StrictMode double-invoke: codes are single-use
    ranRef.current = true;

    const code = searchParams.get('code');
    const oauthError = searchParams.get('error');
    const state = searchParams.get('state');
    const expectedState = sessionStorage.getItem(GOOGLE_OAUTH_STATE_KEY);
    sessionStorage.removeItem(GOOGLE_OAUTH_STATE_KEY);

    if (oauthError) {
      setError(oauthError === 'access_denied' ? 'Google sign-in was cancelled.' : `Google sign-in failed (${oauthError}).`);
      return;
    }
    if (!code) {
      setError('No sign-in code was returned by Google.');
      return;
    }
    if (expectedState && state !== expectedState) {
      setError('Security check failed (state mismatch). Please try signing in again.');
      return;
    }

    completeGoogleLogin(code).then((result) => {
      if (result.success) {
        navigate('/dashboard', { replace: true });
      } else {
        setError(result.error || 'Google sign-in failed. Please try again.');
      }
    });
  }, [searchParams, completeGoogleLogin, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 px-4">
      <div className="surface-card rounded-2xl p-8 border border-slate-800 max-w-md w-full text-center">
        <div className="flex justify-center mb-4"><BrandLogo size="sm" /></div>
        {error ? (
          <>
            <p className="text-rose-400 text-sm mb-6">{error}</p>
            <Link to="/auth" className="inline-flex items-center gap-2 text-indigo-400 hover:text-indigo-300 text-sm font-medium">
              <FiArrowLeft className="w-4 h-4" /> Back to sign in
            </Link>
          </>
        ) : (
          <>
            <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm text-slate-400">Signing you in with Google…</p>
          </>
        )}
      </div>
    </div>
  );
}
