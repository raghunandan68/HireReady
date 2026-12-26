import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiMail, FiArrowRight, FiArrowLeft, FiCheck, FiShield } from 'react-icons/fi';
import toast from 'react-hot-toast';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

const CODE_LENGTH = 6;
const RESEND_COOLDOWN = 60;

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, verifyEmailCode, resendVerificationCode } = useAuth();
  const email = (searchParams.get('email') || '').trim().toLowerCase();

  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  const fullCode = code.join('');

  const handleChange = (index: number, value: string) => {
    const digits = value.replace(/\D/g, '');
    if (!digits) {
      const next = [...code];
      next[index] = '';
      setCode(next);
      return;
    }
    // Support typing/pasting into any box: fill forward from that box.
    const next = [...code];
    let pos = index;
    for (const ch of digits.slice(0, CODE_LENGTH - index)) {
      next[pos++] = ch;
    }
    setCode(next);
    const focusPos = Math.min(pos, CODE_LENGTH - 1);
    inputsRef.current[focusPos]?.focus();
    if (next.join('').length === CODE_LENGTH) {
      handleVerify(next.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleVerify(fullCode);
  };

  const handleVerify = async (value: string) => {
    if (!email) {
      setError('Missing email. Please go back and register again.');
      return;
    }
    if (value.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code sent to ${email}.`);
      return;
    }
    setError('');
    setLoading(true);
    const result = await verifyEmailCode(email, value);
    setLoading(false);
    if (result.success) {
      toast.success('Email verified — welcome to HireReady!');
      navigate('/dashboard', { replace: true });
    } else {
      setError(result.error || 'Invalid or expired code. Please try again.');
    }
  };

  const handleResend = async () => {
    if (!email || cooldown > 0 || resending) return;
    setResending(true);
    setError('');
    const result = await resendVerificationCode(email);
    setResending(false);
    if (result.success) {
      toast.success(`A new code was sent to ${email}`);
      setCooldown(RESEND_COOLDOWN);
    } else {
      setError(result.error || 'Could not resend the code. Please try again.');
    }
  };

  if (!email) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 px-4">
        <div className="surface-card rounded-2xl p-8 border border-slate-800 max-w-md w-full text-center">
          <BrandLogo size="sm" />
          <p className="text-sm text-slate-400 mt-4 mb-6">No email address was provided for verification.</p>
          <Link to="/auth" className="inline-flex items-center gap-2 text-indigo-400 hover:text-indigo-300 text-sm font-medium">
            <FiArrowLeft className="w-4 h-4" /> Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-950 text-slate-100">
      <div className="ink hidden lg:flex lg:w-1/2 relative bg-slate-950 border-r border-slate-800/80 p-12 flex-col justify-between overflow-hidden">
        <div className="relative z-10"><BrandLogo size="lg" /></div>
        <div className="relative z-10 max-w-lg my-auto space-y-6">
          <span className="text-xs font-mono text-indigo-400 font-semibold">One last step</span>
          <h2 className="text-3xl font-bold text-white font-display leading-tight">
            Confirm it&apos;s really you.
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            We sent a {CODE_LENGTH}-digit verification code to your email. Enter it to finish creating
            your HireReady account — it expires in about an hour.
          </p>
          <div className="flex items-center gap-2.5 text-xs text-slate-300">
            <div className="w-5 h-5 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <FiShield className="w-3 h-3" />
            </div>
            <span>Google sign-in users skip this — Google already verified your email.</span>
          </div>
        </div>
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500 border-t border-slate-800/60 pt-4 font-mono">
          <span>&copy; {new Date().getFullYear()} HireReady</span>
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-indicator" /> Secure Authentication
          </span>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 py-12 bg-slate-950">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between mb-8">
            <Link to="/auth" className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors">
              <FiArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
            </Link>
            <div className="lg:hidden"><BrandLogo size="sm" /></div>
          </div>

          <div className="surface-card rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-elevated">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
              <FiMail className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white font-display">Check your email</h1>
            <p className="text-xs text-slate-400 mt-1 mb-6">
              Enter the {CODE_LENGTH}-digit code sent to{' '}
              <span className="text-slate-200 font-medium">{email}</span>. Check spam/promotions if you don&apos;t see it.
            </p>

            <AnimatePresence>
              {error && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                  className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0 mt-1.5" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex gap-2 sm:gap-3 justify-between" role="group" aria-label="Verification code">
                {code.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => { inputsRef.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={i === 0 ? 'one-time-code' : 'off'}
                    maxLength={i === 0 ? CODE_LENGTH : 1}
                    value={digit}
                    onChange={(e) => handleChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    onFocus={(e) => e.target.select()}
                    aria-label={`Digit ${i + 1}`}
                    className="w-full aspect-square max-w-[52px] text-center text-lg font-semibold bg-slate-950 border border-slate-700/80 rounded-lg text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                ))}
              </div>

              <button type="submit" disabled={loading || fullCode.length !== CODE_LENGTH}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-slate-950 font-semibold rounded-lg shadow-subtle flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <><FiCheck className="w-4 h-4" /><span>Verify &amp; Enter</span><FiArrowRight className="w-4 h-4" /></>
                )}
              </button>
            </form>

            <div className="mt-6 text-center text-xs text-slate-500">
              Didn&apos;t get the code?{' '}
              <button type="button" onClick={handleResend} disabled={cooldown > 0 || resending}
                className="text-indigo-400 hover:text-indigo-300 font-medium disabled:text-slate-600 disabled:cursor-not-allowed">
                {resending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
            </div>
            <p className="mt-4 text-center text-[11px] text-slate-600">
              Wrong email?{' '}
              <Link to="/auth" className="text-slate-400 hover:text-white underline underline-offset-2">Go back and fix it</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
