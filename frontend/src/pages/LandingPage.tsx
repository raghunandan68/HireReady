import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion';
import {
  FiArrowRight, FiCheck, FiChevronDown, FiCode, FiCpu, FiUsers,
  FiTarget, FiTrendingUp, FiZap, FiShield, FiMic, FiMessageSquare,
  FiStar, FiMenu, FiX, FiPlay, FiBarChart2, FiFileText, FiTerminal,
  FiMonitor, FiAward, FiClock, FiGlobe, FiLock
} from 'react-icons/fi';

const fadeInUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } }
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }
};

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const duration = 2000;
    const increment = target / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [isInView, target]);

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

function ParticlesField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: { x: number; y: number; vx: number; vy: number; size: number; opacity: number }[] = [];
    const count = 80;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: Math.random() * 2 + 0.5,
        opacity: Math.random() * 0.5 + 0.1,
      });
    }

    let animId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(99, 102, 241, ${p.opacity})`;
        ctx.fill();

        particles.forEach((p2, j) => {
          if (i >= j) return;
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(99, 102, 241, ${0.08 * (1 - dist / 150)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });
      animId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />;
}

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? 'glass-nav py-3' : 'py-5 bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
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
          <span className="text-xl font-bold text-white tracking-tight">
            Hire<span className="gradient-text">Ready</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          {['Features', 'How It Works', 'Testimonials', 'FAQ'].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
              className="text-sm text-dark-400 hover:text-white transition-colors duration-300 relative group"
            >
              {item}
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-primary-500 to-purple-500 transition-all duration-300 group-hover:w-full" />
            </a>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/auth"
            className="px-4 py-2 text-sm font-medium text-dark-300 hover:text-white transition-colors duration-300"
          >
            Log in
          </Link>
          <Link
            to="/auth"
            className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-purple-600 rounded-xl hover:from-primary-500 hover:to-purple-500 transition-all duration-300 shadow-glow hover:shadow-glow-lg hover:scale-105 btn-glow ripple"
          >
            Get Started
          </Link>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden text-dark-400 hover:text-white transition-colors"
        >
          {mobileOpen ? <FiX className="w-6 h-6" /> : <FiMenu className="w-6 h-6" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden glass-nav border-t border-dark-700/50"
          >
            <div className="px-6 py-4 space-y-3">
              {['Features', 'How It Works', 'Testimonials', 'FAQ'].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm text-dark-400 hover:text-white transition-colors py-2"
                >
                  {item}
                </a>
              ))}
              <div className="pt-3 border-t border-dark-700/50 space-y-2">
                <Link to="/auth" className="block text-center py-2.5 text-sm text-dark-300 hover:text-white transition-colors">
                  Log in
                </Link>
                <Link to="/auth" className="block text-center py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-purple-600 rounded-xl">
                  Get Started
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}

function HeroSection() {
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const opacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
      <ParticlesField />

      <div className="absolute inset-0 hero-gradient" />
      <div className="absolute inset-0 grid-pattern" />

      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-600/20 rounded-full blur-3xl animate-blob" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl animate-blob" style={{ animationDelay: '2s' }} />
      <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl animate-blob" style={{ animationDelay: '4s' }} />

      <motion.div style={{ y, opacity }} className="relative z-10 max-w-6xl mx-auto px-6 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-white leading-[1.05] tracking-tight mb-6"
        >
          Ace Every
          <br />
          <span className="gradient-text">Interview</span> with AI
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="text-lg md:text-xl text-dark-400 max-w-2xl mx-auto mb-10 leading-relaxed"
        >
          Practice with AI mock interviews, real-time proctoring, coding challenges,
          and get instant personalized feedback — all in one platform.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.7 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Link
            to="/auth"
            className="group px-8 py-4 text-base font-semibold text-white bg-gradient-to-r from-primary-600 to-purple-600 rounded-2xl hover:from-primary-500 hover:to-purple-500 transition-all duration-300 shadow-glow hover:shadow-glow-xl hover:scale-105 flex items-center gap-2 btn-glow ripple"
          >
            Start Practicing Free
            <FiArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 1 }}
          className="mt-16 relative max-w-4xl mx-auto"
        >
          <div className="absolute -inset-4 bg-gradient-to-r from-primary-600/20 via-purple-600/20 to-primary-600/20 rounded-3xl blur-2xl opacity-50" />
          <div className="relative glass-card rounded-2xl p-6 overflow-hidden">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="ml-3 text-xs text-dark-500 font-mono">HireReady — Mock Interview</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="glass rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs text-primary-400 font-medium">
                  <FiCpu className="w-3.5 h-3.5" />
                  AI Interviewer
                </div>
                <div className="space-y-2">
                  <div className="bg-dark-800/50 rounded-lg p-3 text-sm text-dark-200">
                    "Tell me about a time you handled a conflict in a team project."
                  </div>
                  <div className="bg-primary-600/10 border border-primary-500/20 rounded-lg p-3 text-sm text-dark-200 ml-4">
                    "I resolved a disagreement between two developers by facilitating..."
                  </div>
                </div>
              </div>
              <div className="glass rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs text-green-400 font-medium">
                  <FiTerminal className="w-3.5 h-3.5" />
                  Code Editor
                </div>
                <div className="bg-dark-950 rounded-lg p-3 font-mono text-xs">
                  <span className="text-purple-400">def</span> <span className="text-blue-400">two_sum</span><span className="text-dark-400">(nums, target):</span>
                  <br />
                  <span className="text-dark-500">{"  "}lookup = {"{}"}</span>
                  <br />
                  <span className="text-purple-400">{"  "}for</span> <span className="text-dark-200">i, num</span> <span className="text-purple-400">in</span> <span className="text-dark-200">enumerate(nums):</span>
                  <br />
                  <span className="text-dark-500">{"    "}if</span> <span className="text-dark-200">target - num</span> <span className="text-purple-400">in</span> <span className="text-dark-200">lookup:</span>
                  <br />
                  <span className="text-dark-500">{"      "}return</span> <span className="text-dark-200">[lookup[target - num], i]</span>
                  <br />
                  <span className="text-dark-500">{"    "}lookup[num]</span> <span className="text-dark-200">= i</span>
                </div>
              </div>
              <div className="glass rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs text-yellow-400 font-medium">
                  <FiBarChart2 className="w-3.5 h-3.5" />
                  Live Analytics
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-dark-400">Confidence</span>
                      <span className="text-green-400">87%</span>
                    </div>
                    <div className="h-1.5 bg-dark-800 rounded-full overflow-hidden">
                      <div className="h-full w-[87%] bg-gradient-to-r from-green-500 to-emerald-400 rounded-full" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-dark-400">Clarity</span>
                      <span className="text-primary-400">92%</span>
                    </div>
                    <div className="h-1.5 bg-dark-800 rounded-full overflow-hidden">
                      <div className="h-full w-[92%] bg-gradient-to-r from-primary-500 to-purple-400 rounded-full" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-dark-400">Technical</span>
                      <span className="text-blue-400">78%</span>
                    </div>
                    <div className="h-1.5 bg-dark-800 rounded-full overflow-hidden">
                      <div className="h-full w-[78%] bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}

const features = [
  {
    icon: FiCpu,
    title: 'AI Mock Interviews',
    description: 'Practice with an AI interviewer that adapts to your role, level, and industry. Real-time voice and text interaction.',
    color: 'from-primary-500 to-blue-500',
    glow: 'group-hover:shadow-glow',
  },
  {
    icon: FiTerminal,
    title: 'Live Code Editor',
    description: 'Write and run code in Python, JavaScript, Java, C++, and more. Built-in syntax highlighting and instant execution.',
    color: 'from-green-500 to-emerald-500',
    glow: 'group-hover:shadow-glow-success',
  },
  {
    icon: FiShield,
    title: 'Smart Proctoring',
    description: 'AI-powered face detection, tab-switch monitoring, and fullscreen enforcement ensure authentic practice sessions.',
    color: 'from-red-500 to-orange-500',
    glow: 'group-hover:shadow-glow-danger',
  },
  {
    icon: FiMic,
    title: 'Voice Interviews',
    description: 'Speak your answers naturally with real-time speech-to-text transcription. Practice verbal communication skills.',
    color: 'from-purple-500 to-pink-500',
    glow: 'group-hover:shadow-glow',
  },
  {
    icon: FiBarChart2,
    title: 'Performance Analytics',
    description: 'Track your confidence, clarity, and technical scores across sessions. Identify strengths and areas to improve.',
    color: 'from-yellow-500 to-amber-500',
    glow: 'group-hover:shadow-glow',
  },
  {
    icon: FiFileText,
    title: 'Instant AI Feedback',
    description: 'Get detailed, personalized feedback after every interview with actionable tips to improve your performance.',
    color: 'from-cyan-500 to-blue-500',
    glow: 'group-hover:shadow-glow',
  },
];

const steps = [
  {
    step: '01',
    title: 'Choose Your Path',
    description: 'Select your target role, interview type, difficulty level, and question category.',
    icon: FiTarget,
  },
  {
    step: '02',
    title: 'Verify & Enter',
    description: 'Quick camera and microphone check to set up your proctored interview environment.',
    icon: FiMonitor,
  },
  {
    step: '03',
    title: 'Practice & Code',
    description: 'Answer AI-generated questions, write code, or speak your responses in real-time.',
    icon: FiCode,
  },
  {
    step: '04',
    title: 'Get Feedback',
    description: 'Receive comprehensive AI analysis with scores, strengths, and improvement areas.',
    icon: FiAward,
  },
];

const testimonials = [
  {
    name: 'Sarah Chen',
    role: 'Software Engineer at Google',
    content: 'HireReady helped me land my dream job at Google. The AI mock interviews were incredibly realistic, and the feedback was spot-on.',
    rating: 5,
    avatar: 'SC',
  },
  {
    name: 'Marcus Johnson',
    role: 'Product Manager at Meta',
    content: 'The behavioral interview practice was a game-changer. I went from nervous to confident in just two weeks of daily practice.',
    rating: 5,
    avatar: 'MJ',
  },
  {
    name: 'Priya Sharma',
    role: 'Data Scientist at Amazon',
    content: 'The coding challenges and system design rounds prepared me perfectly. The proctoring feature made practice sessions feel authentic.',
    rating: 5,
    avatar: 'PS',
  },
  {
    name: 'Alex Rivera',
    role: 'Frontend Developer at Netflix',
    content: 'I practiced every day for a month and got offers from 3 top companies. The analytics helped me focus on my weak areas.',
    rating: 5,
    avatar: 'AR',
  },
];

const stats = [
  { value: 50, suffix: 'K+', label: 'Active Users' },
  { value: 200, suffix: 'K+', label: 'Interviews Completed' },
  { value: 89, suffix: '%', label: 'Success Rate' },
  { value: 4.9, suffix: '/5', label: 'User Rating' },
];

const faqs = [
  {
    q: 'Is HireReady free to use?',
    a: 'Yes! HireReady offers a generous free tier with access to AI mock interviews, coding practice, and basic feedback. Premium plans unlock advanced analytics and unlimited sessions.',
  },
  {
    q: 'How realistic are the AI interviews?',
    a: 'Our AI interviewer uses advanced language models trained on thousands of real interview scenarios. It adapts to your responses, asks follow-up questions, and provides nuanced feedback just like a human interviewer.',
  },
  {
    q: 'What programming languages are supported?',
    a: 'We support Python, JavaScript, TypeScript, Java, C++, C#, Go, Rust, and more. Our code editor includes syntax highlighting, auto-completion, and instant execution.',
  },
  {
    q: 'Can I practice behavioral interviews?',
    a: 'Absolutely! HireReady covers technical, behavioral, HR, system design, and managerial interview rounds. Each type has tailored questions and evaluation criteria.',
  },
  {
    q: 'How does the proctoring work?',
    a: 'Our AI proctoring uses your webcam for face detection, monitors tab switching, and enforces fullscreen mode to ensure authentic practice sessions that mirror real interview conditions.',
  },
  {
    q: 'Do I need any special equipment?',
    a: 'Just a computer with a webcam, microphone, and a modern web browser. No downloads or installations needed — everything runs in your browser.',
  },
];

function FeaturesSection() {
  return (
    <section id="features" className="relative py-32 overflow-hidden">
      <div className="absolute inset-0 dot-pattern opacity-30" />
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          variants={staggerContainer}
          className="text-center mb-16"
        >
          <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-6">
            <FiStar className="w-4 h-4 text-primary-400" />
            <span className="text-xs font-medium text-dark-300">Features</span>
          </motion.div>
          <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold text-white mb-4">
            Everything you need to
            <br />
            <span className="gradient-text">crack your next interview</span>
          </motion.h2>
          <motion.p variants={fadeInUp} className="text-dark-400 text-lg max-w-2xl mx-auto">
            From AI-powered mock interviews to real-time coding and instant feedback — we've got every aspect covered.
          </motion.p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          variants={staggerContainer}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {features.map((f, i) => (
            <motion.div
              key={i}
              variants={scaleIn}
              className={`group glass-card rounded-2xl p-6 hover:border-primary-500/30 transition-all duration-500 cursor-default ${f.glow}`}
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                <f.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-dark-400 text-sm leading-relaxed">{f.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="relative py-32 overflow-hidden">
      <div className="absolute inset-0 grid-pattern opacity-20" />
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          variants={staggerContainer}
          className="text-center mb-16"
        >
          <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-6">
            <FiZap className="w-4 h-4 text-primary-400" />
            <span className="text-xs font-medium text-dark-300">How It Works</span>
          </motion.div>
          <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold text-white mb-4">
            Start interviewing in
            <br />
            <span className="gradient-text">four simple steps</span>
          </motion.h2>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          variants={staggerContainer}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
        >
          {steps.map((s, i) => (
            <motion.div key={i} variants={fadeInUp} className="relative group">
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-12 left-full w-full h-px bg-gradient-to-r from-primary-500/50 to-transparent z-0" />
              )}
              <div className="relative glass-card rounded-2xl p-6 h-full hover:border-primary-500/30 transition-all duration-500 group-hover:shadow-glow">
                <div className="text-5xl font-extrabold text-primary-600/20 mb-3 group-hover:text-primary-600/40 transition-colors">{s.step}</div>
                <div className="w-10 h-10 rounded-xl bg-primary-600/20 flex items-center justify-center mb-4 group-hover:bg-primary-600/30 transition-colors">
                  <s.icon className="w-5 h-5 text-primary-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{s.title}</h3>
                <p className="text-dark-400 text-sm leading-relaxed">{s.description}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function StatsSection() {
  return (
    <section className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-primary-900/30 via-purple-900/20 to-primary-900/30" />
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={staggerContainer}
          className="grid grid-cols-2 md:grid-cols-4 gap-8"
        >
          {stats.map((s, i) => (
            <motion.div key={i} variants={fadeInUp} className="text-center">
              <div className="text-4xl md:text-5xl font-extrabold text-white mb-2">
                <AnimatedCounter target={s.value} suffix={s.suffix} />
              </div>
              <div className="text-dark-400 text-sm font-medium">{s.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  return (
    <section id="testimonials" className="relative py-32 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          variants={staggerContainer}
          className="text-center mb-16"
        >
          <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-6">
            <FiStar className="w-4 h-4 text-yellow-400" />
            <span className="text-xs font-medium text-dark-300">Testimonials</span>
          </motion.div>
          <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold text-white mb-4">
            Loved by <span className="gradient-text">thousands</span>
          </motion.h2>
          <motion.p variants={fadeInUp} className="text-dark-400 text-lg max-w-2xl mx-auto">
            Join thousands of professionals who landed their dream jobs with HireReady.
          </motion.p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          variants={staggerContainer}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {testimonials.map((t, i) => (
            <motion.div
              key={i}
              variants={scaleIn}
              className="glass-card rounded-2xl p-6 hover:border-primary-500/30 transition-all duration-500"
            >
              <div className="flex gap-1 mb-4">
                {Array.from({ length: t.rating }).map((_, j) => (
                  <FiStar key={j} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                ))}
              </div>
              <p className="text-dark-200 text-sm leading-relaxed mb-6">"{t.content}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                  {t.avatar}
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{t.name}</div>
                  <div className="text-xs text-dark-500">{t.role}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faq" className="relative py-32 overflow-hidden">
      <div className="max-w-3xl mx-auto px-6 relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          variants={staggerContainer}
          className="text-center mb-16"
        >
          <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-6">
            <FiMessageSquare className="w-4 h-4 text-primary-400" />
            <span className="text-xs font-medium text-dark-300">FAQ</span>
          </motion.div>
          <motion.h2 variants={fadeInUp} className="text-4xl md:text-5xl font-bold text-white mb-4">
            Frequently asked <span className="gradient-text">questions</span>
          </motion.h2>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={staggerContainer}
          className="space-y-3"
        >
          {faqs.map((faq, i) => (
            <motion.div key={i} variants={fadeInUp} className="glass-card rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="w-full flex items-center justify-between p-5 text-left"
              >
                <span className="text-sm font-medium text-white pr-4">{faq.q}</span>
                <FiChevronDown
                  className={`w-5 h-5 text-dark-400 shrink-0 transition-transform duration-300 ${
                    openIndex === i ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence>
                {openIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="px-5 pb-5 text-sm text-dark-400 leading-relaxed border-t border-dark-700/50 pt-4">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="relative py-32 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary-900/20 to-transparent" />
      <div className="max-w-4xl mx-auto px-6 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-6">
            Ready to <span className="gradient-text">ace your interview?</span>
          </h2>
          <p className="text-lg text-dark-400 mb-10 max-w-2xl mx-auto">
            Join thousands of professionals who transformed their interview skills with HireReady.
            Start practicing today — it's free.
          </p>
          <Link
            to="/auth"
            className="inline-flex items-center gap-2 px-10 py-4 text-lg font-semibold text-white bg-gradient-to-r from-primary-600 to-purple-600 rounded-2xl hover:from-primary-500 hover:to-purple-500 transition-all duration-300 shadow-glow hover:shadow-glow-xl hover:scale-105 btn-glow ripple"
          >
            Get Started for Free
            <FiArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="relative border-t border-dark-700/50 py-12">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <div className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 via-purple-500 to-primary-600 flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
                <svg viewBox="0 0 40 40" fill="none" className="w-5 h-5 relative z-10">
                  <rect x="8" y="10" width="4" height="20" rx="2" fill="white"/>
                  <rect x="28" y="10" width="4" height="20" rx="2" fill="white"/>
                  <rect x="8" y="18" width="24" height="4" rx="2" fill="white"/>
                  <circle cx="34" cy="8" r="3" fill="#fbbf24" opacity="0.9"/>
                  <circle cx="6" cy="32" r="2" fill="#34d399" opacity="0.8"/>
                </svg>
              </div>
              <span className="text-lg font-bold text-white">
                Hire<span className="gradient-text">Ready</span>
              </span>
            </Link>
            <p className="text-sm text-dark-500 leading-relaxed">
              AI-powered interview preparation platform. Practice smarter, not harder.
            </p>
          </div>
          {[
            { title: 'Product', links: ['Features', 'Pricing', 'Changelog', 'Docs'] },
            { title: 'Company', links: ['About', 'Blog', 'Careers', 'Contact'] },
            { title: 'Legal', links: ['Privacy', 'Terms', 'Security'] },
          ].map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-white mb-4">{col.title}</h4>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm text-dark-500 hover:text-dark-200 transition-colors duration-300">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-dark-700/50 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-dark-600">&copy; {new Date().getFullYear()} HireReady. All rights reserved.</p>
          <div className="flex items-center gap-4">
            {['GitHub', 'Twitter', 'LinkedIn'].map((social) => (
              <a key={social} href="#" className="text-xs text-dark-600 hover:text-dark-300 transition-colors duration-300">
                {social}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-dark-950 overflow-hidden">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <StatsSection />
      <TestimonialsSection />
      <FAQSection />
      <CTASection />
      <Footer />
    </div>
  );
}
