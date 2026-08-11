import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
  FiMail, FiLock, FiUser, FiArrowRight, FiZap, FiArrowLeft,
  FiCode, FiBarChart2, FiCpu, FiTarget, FiCheck, FiEye, FiEyeOff
} from 'react-icons/fi';

function AuthParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth * 2;
    canvas.height = canvas.offsetHeight * 2;
    ctx.scale(2, 2);

    const particles: { x: number; y: number; vx: number; vy: number; size: number; opacity: number }[] = [];
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * canvas.offsetWidth,
        y: Math.random() * canvas.offsetHeight,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        size: Math.random() * 2 + 0.5,
        opacity: Math.random() * 0.4 + 0.1,
      });
    }

    let animId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.offsetWidth) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.offsetHeight) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(129, 140, 248, ${p.opacity})`;
        ctx.fill();
      });
      animId = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(animId);
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

const floatingCards = [
  { icon: FiCpu, label: 'AI Interviewer', x: '3%', y: '8%', delay: 0, color: 'from-primary-500 to-blue-500' },
  { icon: FiCode, label: 'Code Editor', x: '60%', y: '8%', delay: 0.5, color: 'from-green-500 to-emerald-500' },
  { icon: FiTarget, label: 'Mock Interview', x: '3%', y: '82%', delay: 1, color: 'from-purple-500 to-pink-500' },
  { icon: FiBarChart2, label: 'Analytics', x: '60%', y: '82%', delay: 1.5, color: 'from-yellow-500 to-amber-500' },
];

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
  const [focusedField, setFocusedField] = useState<string | null>(null);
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
        if (result.success) navigate('/dashboard');
        else setError(result.error || 'Invalid email or password');
      } else {
        if (!name.trim()) { setError('Name is required'); setLoading(false); return; }
        if (password !== confirmPassword) { setError('Passwords do not match'); setLoading(false); return; }
        const result = await register(email, password, name);
        if (result.success) {
          setSuccess('Account created successfully! Please login.');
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
      setError('Something went wrong');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Panel - Animated Illustration */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-dark-950">
        <div className="absolute inset-0 aurora-bg opacity-50" />
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <AuthParticles />

        <div className="absolute top-20 left-20 w-72 h-72 bg-primary-600/20 rounded-full blur-3xl animate-blob" />
        <div className="absolute bottom-20 right-20 w-72 h-72 bg-purple-600/20 rounded-full blur-3xl animate-blob" style={{ animationDelay: '3s' }} />

        {floatingCards.map((card, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 + card.delay, duration: 0.6 }}
            className="absolute glass-card rounded-xl p-3 flex items-center gap-2.5"
            style={{ left: card.x, top: card.y }}
          >
            <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${card.color} flex items-center justify-center`}>
              <card.icon className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs font-medium text-dark-200 whitespace-nowrap">{card.label}</span>
          </motion.div>
        ))}

        <div className="relative z-20 flex flex-col justify-center px-16 max-w-xl">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
          >
            <Link to="/" className="flex items-center gap-2.5 mb-12 group">
              <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 via-purple-500 to-primary-600 flex items-center justify-center shadow-glow transition-all duration-300 group-hover:shadow-glow-lg group-hover:scale-110 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
                <svg viewBox="0 0 40 40" fill="none" className="w-6 h-6 relative z-10">
                  <rect x="8" y="10" width="4" height="20" rx="2" fill="white"/>
                  <rect x="28" y="10" width="4" height="20" rx="2" fill="white"/>
                  <rect x="8" y="18" width="24" height="4" rx="2" fill="white"/>
                  <circle cx="34" cy="8" r="3" fill="#fbbf24" opacity="0.9"/>
                  <circle cx="6" cy="32" r="2" fill="#34d399" opacity="0.8"/>
                </svg>
              </div>
              <span className="text-2xl font-bold text-white tracking-tight">
                Hire<span className="gradient-text">Ready</span>
              </span>
            </Link>

            <h2 className="text-4xl font-bold text-white leading-tight mb-6">
              Master your next
              <br />
              <span className="gradient-text">interview with AI</span>
            </h2>

            <p className="text-dark-400 text-lg leading-relaxed mb-10">
              Practice with realistic AI interviews, get instant feedback, and track your
              progress — all in one platform designed to help you land your dream job.
            </p>

            <div className="space-y-4">
              {[
                'AI-powered mock interviews for any role',
                'Real-time code editor with instant execution',
                'Detailed performance analytics and feedback',
              ].map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.8 + i * 0.15 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-6 h-6 rounded-full bg-primary-600/20 flex items-center justify-center shrink-0">
                    <FiCheck className="w-3.5 h-3.5 text-primary-400" />
                  </div>
                  <span className="text-sm text-dark-300">{feature}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right Panel - Auth Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-dark-950 relative">
        <div className="absolute inset-0 hero-gradient opacity-30" />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md relative z-10"
        >
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2.5 group mb-4">
              <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 via-purple-500 to-primary-600 flex items-center justify-center shadow-glow overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
                <svg viewBox="0 0 40 40" fill="none" className="w-6 h-6 relative z-10">
                  <rect x="8" y="10" width="4" height="20" rx="2" fill="white"/>
                  <rect x="28" y="10" width="4" height="20" rx="2" fill="white"/>
                  <rect x="8" y="18" width="24" height="4" rx="2" fill="white"/>
                  <circle cx="34" cy="8" r="3" fill="#fbbf24" opacity="0.9"/>
                  <circle cx="6" cy="32" r="2" fill="#34d399" opacity="0.8"/>
                </svg>
              </div>
              <span className="text-2xl font-bold text-white tracking-tight">
                Hire<span className="gradient-text">Ready</span>
              </span>
            </Link>
          </div>

          {/* Back to home */}
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-dark-500 hover:text-dark-200 transition-colors mb-6">
            <FiArrowLeft className="w-4 h-4" />
            Back to home
          </Link>

          {/* Header */}
          <motion.div
            key={isLogin ? 'login' : 'signup'}
            initial={{ opacity: 0, x: isLogin ? -20 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h1 className="text-3xl font-bold text-white mb-2">
              {isLogin ? 'Welcome back' : 'Create account'}
            </h1>
            <p className="text-dark-400 mb-8">
              {isLogin ? 'Sign in to continue your interview practice' : 'Start your journey to acing interviews'}
            </p>
          </motion.div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Success */}
          <AnimatePresence>
            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm"
              >
                {success}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  key="name"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className={`relative group ${focusedField === 'name' ? 'ring-1 ring-primary-500/30 rounded-xl' : ''}`}>
                    <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500 group-focus-within:text-primary-400 transition-colors" />
                    <input
                      type="text"
                      placeholder="Full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onFocus={() => setFocusedField('name')}
                      onBlur={() => setFocusedField(null)}
                      className="w-full pl-11 pr-4 py-3.5 bg-dark-900/60 border border-dark-700/50 rounded-xl text-white placeholder-dark-600 focus:border-primary-500/50 focus:bg-dark-900/80 transition-all duration-300 text-sm"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className={`relative group ${focusedField === 'email' ? 'ring-1 ring-primary-500/30 rounded-xl' : ''}`}>
              <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500 group-focus-within:text-primary-400 transition-colors" />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                required
                className="w-full pl-11 pr-4 py-3.5 bg-dark-900/60 border border-dark-700/50 rounded-xl text-white placeholder-dark-600 focus:border-primary-500/50 focus:bg-dark-900/80 transition-all duration-300 text-sm"
              />
            </div>

            <div className={`relative group ${focusedField === 'password' ? 'ring-1 ring-primary-500/30 rounded-xl' : ''}`}>
              <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500 group-focus-within:text-primary-400 transition-colors" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                required
                className="w-full pl-11 pr-11 py-3.5 bg-dark-900/60 border border-dark-700/50 rounded-xl text-white placeholder-dark-600 focus:border-primary-500/50 focus:bg-dark-900/80 transition-all duration-300 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-500 hover:text-dark-300 transition-colors"
              >
                {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
              </button>
            </div>

            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  key="confirmPassword"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className={`relative group ${focusedField === 'confirmPassword' ? 'ring-1 ring-primary-500/30 rounded-xl' : ''}`}>
                    <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500 group-focus-within:text-primary-400 transition-colors" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Confirm password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      onFocus={() => setFocusedField('confirmPassword')}
                      onBlur={() => setFocusedField(null)}
                      required
                      className="w-full pl-11 pr-4 py-3.5 bg-dark-900/60 border border-dark-700/50 rounded-xl text-white placeholder-dark-600 focus:border-primary-500/50 focus:bg-dark-900/80 transition-all duration-300 text-sm"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {isLogin && (
              <div className="flex items-center justify-end">
                <button type="button" className="text-xs text-primary-400 hover:text-primary-300 transition-colors">
                  Forgot password?
                </button>
              </div>
            )}

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-primary-600 to-purple-600 hover:from-primary-500 hover:to-purple-500 text-white font-semibold rounded-xl shadow-glow hover:shadow-glow-lg transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm btn-glow ripple"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {isLogin ? 'Sign In' : 'Create Account'}
                  <FiArrowRight className="w-4 h-4" />
                </>
              )}
            </motion.button>
          </form>

          {/* Toggle */}
          <p className="text-center text-dark-500 text-sm mt-6">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              onClick={() => { setIsLogin(!isLogin); setError(''); setSuccess(''); }}
              className="text-primary-400 hover:text-primary-300 font-medium transition-colors"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
