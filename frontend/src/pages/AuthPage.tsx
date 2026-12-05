import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
  FiMail, FiLock, FiUser, FiArrowRight, FiArrowLeft,
  FiCheck, FiEye, FiEyeOff, FiShield, FiCode, FiAward
} from 'react-icons/fi';
import BrandLogo from '../components/BrandLogo';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isLogin) {
        const result = await login(email, password);
        if (result.success) {
          navigate('/dashboard');
        } else {
          setError(result.error || 'Invalid email or password');
        }
      } else {
        if (!name.trim()) {
          setError('Name is required');
          setLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match');
          setLoading(false);
          return;
        }
        const result = await register(email, password, name);
        if (result.success) {
          setSuccess('Account created successfully! Please sign in.');
          setIsLogin(true);
          setEmail('');
          setPassword('');
          setConfirmPassword('');
          setName('');
        } else {
          setError(result.error || 'Registration failed');
        }
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#070b14] text-slate-100">
      {/* Left Panel - Brand & Value Proposition Showcase */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#090d16] border-r border-slate-800/80 p-12 flex-col justify-between overflow-hidden bg-subtle-grid">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/5 blur-[100px] rounded-full pointer-events-none" />

        <div className="relative z-10">
          <BrandLogo size="lg" />
        </div>

        {/* Center Presentation Card */}
        <div className="relative z-10 max-w-lg my-auto space-y-8">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-indigo-400 font-semibold">
              Engineered Interview Training
            </span>
            <h2 className="text-3xl font-bold text-white mt-2 mb-4 font-display leading-tight">
              Master technical & behavioral rounds with AI rubrics tailored to your target role.
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Practice with real code compilers and get feedback on your solutions, just like top engineering interviews.
            </p>
          </div>

          {/* Testimonial / Evidence Snippet */}
          <div className="surface-card rounded-xl p-5 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-amber-400 text-xs">
              <FiAward className="w-4 h-4" />
              <span className="font-semibold uppercase tracking-wider text-[11px] font-mono">
                Staff Candidate Feedback
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed italic">
              "The LRU cache and distributed rate limiter questions were spot-on with what I was asked during my L6 on-site. The post-session feedback rubric pinpointed my edge-case handling immediately."
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs text-slate-400">
              <span className="font-medium text-slate-200">Senior Backend Engineer</span>
              <span className="text-slate-500 font-mono text-[11px]">Hired at Tier-1 Tech</span>
            </div>
          </div>

          {/* Feature Checklist */}
          <div className="space-y-3 pt-2">
            {[
              'Real-time multi-language code compiler (30+ languages)',
              'Speech-to-text recording with STAR method evaluation',
              'Online proctoring and attention tracking',
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2.5 text-xs text-slate-300">
                <div className="w-5 h-5 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 text-indigo-400">
                  <FiCheck className="w-3 h-3" />
                </div>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Meta */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500 border-t border-slate-800/60 pt-4 font-mono">
          <span>&copy; {new Date().getFullYear()} HireReady</span>
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-indicator" />
            Secure Authentication
          </span>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 py-12 relative bg-[#070b14]">
        <div className="w-full max-w-md">
          {/* Top navigation / Back link */}
          <div className="flex items-center justify-between mb-8">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              <FiArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>

            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
          </div>

          {/* Form Card */}
          <div className="surface-card rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-elevated">
            {/* Header with Title and Mode Switcher */}
            <div className="mb-6">
              <h1 className="text-xl sm:text-2xl font-bold text-white font-display">
                {isLogin ? 'Sign in to your account' : 'Create candidate account'}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {isLogin
                  ? 'Access your practice sessions, compiler sandbox, and feedback history.'
                  : 'Start practicing with calibrated AI mock interviews.'}
              </p>
            </div>

            {/* Segmented Tab Toggle */}
            <div className="flex p-1 bg-[#090d16] rounded-lg border border-slate-800 mb-6 text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(true);
                  setError('');
                  setSuccess('');
                }}
                className={`flex-1 py-2 rounded-md transition-all ${
                  isLogin
                    ? 'bg-indigo-600 text-white shadow-subtle font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLogin(false);
                  setError('');
                  setSuccess('');
                }}
                className={`flex-1 py-2 rounded-md transition-all ${
                  !isLogin
                    ? 'bg-indigo-600 text-white shadow-subtle font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Alert Messages */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-start gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0 mt-1.5" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-start gap-2"
                >
                  <FiCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{success}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <FiUser className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Jane Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required={!isLogin}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#070b14] border border-slate-700/80 rounded-lg text-white placeholder-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    placeholder="candidate@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-[#070b14] border border-slate-700/80 rounded-lg text-white placeholder-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-10 pr-10 py-2.5 bg-[#070b14] border border-slate-700/80 rounded-lg text-white placeholder-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {!isLogin && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Repeat your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required={!isLogin}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#070b14] border border-slate-700/80 rounded-lg text-white placeholder-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg shadow-subtle hover:shadow transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{isLogin ? 'Sign In to Studio' : 'Create Account & Enter'}</span>
                    <FiArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
