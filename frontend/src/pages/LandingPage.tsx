import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiArrowRight, FiCheck, FiChevronDown, FiCode, FiCpu,
  FiTarget, FiTrendingUp, FiShield, FiMic, FiMessageSquare,
  FiMenu, FiX, FiPlay, FiBarChart2, FiTerminal,
  FiMonitor, FiAward, FiClock, FiLock, FiCheckCircle
} from 'react-icons/fi';
import BrandLogo from '../components/BrandLogo';

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.1 } }
};

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'nav-blur py-3.5 shadow-subtle' : 'py-5 bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
        <BrandLogo size="md" />

        <div className="hidden md:flex items-center gap-7">
          <a
            href="#platform"
            className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
          >
            Platform
          </a>
          <a
            href="#roles"
            className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
          >
            Role Tracks
          </a>
          <a
            href="#workflow"
            className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
          >
            Methodology
          </a>
          <a
            href="#faq"
            className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
          >
            FAQ
          </a>
        </div>

        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/auth"
            className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/auth"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm hover:shadow transition-all"
          >
            Get Started
            <FiArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 text-slate-400 hover:text-white transition-colors rounded-lg bg-slate-900 border border-slate-800"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <FiX className="w-5 h-5" /> : <FiMenu className="w-5 h-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden nav-blur border-b border-slate-800"
          >
            <div className="px-5 py-4 space-y-3">
              <a
                href="#platform"
                onClick={() => setMobileOpen(false)}
                className="block text-sm font-medium text-slate-300 hover:text-white py-1.5"
              >
                Platform
              </a>
              <a
                href="#roles"
                onClick={() => setMobileOpen(false)}
                className="block text-sm font-medium text-slate-300 hover:text-white py-1.5"
              >
                Role Tracks
              </a>
              <a
                href="#workflow"
                onClick={() => setMobileOpen(false)}
                className="block text-sm font-medium text-slate-300 hover:text-white py-1.5"
              >
                Methodology
              </a>
              <a
                href="#faq"
                onClick={() => setMobileOpen(false)}
                className="block text-sm font-medium text-slate-300 hover:text-white py-1.5"
              >
                FAQ
              </a>
              <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
                <Link
                  to="/auth"
                  className="w-full text-center py-2 text-sm text-slate-300 hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth"
                  className="w-full text-center py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

function HeroSection() {
  return (
    <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-28 overflow-hidden bg-subtle-grid">
      {/* Subtle radial ambient glow at the top */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-indigo-500/10 blur-[120px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 text-center">

        {/* Main Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white max-w-5xl mx-auto leading-[1.08] mb-6 font-display"
        >
          The high-precision AI interview coach that gets you <span className="accent-gradient">hired.</span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-base sm:text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed"
        >
          Practice with realistic AI interviewers, an integrated multi-language code compiler,
          conversational speech-to-text evaluation, and strict proctoring verification.
        </motion.p>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-16"
        >
          <Link
            to="/auth"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-subtle hover:shadow transition-all group"
          >
            Start Practicing Free
            <FiArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <a
            href="#platform"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl transition-all"
          >
            Explore Platform Architecture
          </a>
        </motion.div>

        {/* Interactive Workspace Preview Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="relative max-w-5xl mx-auto rounded-2xl p-1.5 bg-gradient-to-b from-slate-700/40 via-slate-800/20 to-transparent border border-slate-800 shadow-2xl"
        >
          <div className="rounded-xl bg-[#090d16] border border-slate-800 overflow-hidden text-left">
            {/* Window Topbar */}
            <div className="bg-[#0b1120] border-b border-slate-800 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-slate-700" />
                <div className="w-3 h-3 rounded-full bg-slate-700" />
                <div className="w-3 h-3 rounded-full bg-slate-700" />
                <span className="ml-3 text-xs text-slate-400 font-mono">
                  HireReady Studio &bull; Software Engineer (Technical Round)
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-indicator" />
                  PROCTORED &bull; 1 CANDIDATE
                </span>
                <span className="text-xs font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                  24:18 REMAINING
                </span>
              </div>
            </div>

            {/* Split Mockup Content */}
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
              {/* Question & AI Prompter */}
              <div className="lg:col-span-4 p-5 space-y-4 bg-[#080c14]">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    QUESTION 1 OF 3
                  </span>
                  <span className="text-xs text-amber-400 font-medium">Medium Difficulty</span>
                </div>
                <h4 className="text-sm font-semibold text-slate-100">
                  Design an LRU Cache with O(1) Get and Put
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Implement an LRU (Least Recently Used) cache mechanism supporting fast key lookups and constant-time eviction when maximum capacity is exceeded.
                </p>
                <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-xs space-y-1.5">
                  <p className="font-semibold text-slate-300">Constraints:</p>
                  <p className="text-slate-400 font-mono text-[11px]">&bull; capacity &ge; 1</p>
                  <p className="text-slate-400 font-mono text-[11px]">&bull; get(key) and put(key, val) run in O(1)</p>
                </div>
              </div>

              {/* Live Code Area */}
              <div className="lg:col-span-5 p-5 space-y-3 bg-[#070b14]">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <FiTerminal className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="text-xs font-mono text-slate-300">lru_cache.py</span>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-400">Ready to execute</span>
                </div>
                <pre className="text-xs font-mono leading-5 text-slate-300 overflow-x-auto">
                  <span className="text-indigo-400">class</span> <span className="text-blue-300">Node</span>:
                  <br />
                  {"    "}<span className="text-indigo-400">def</span> <span className="text-blue-300">__init__</span>(self, key, val):
                  <br />
                  {"        "}self.key, self.val = key, val
                  <br />
                  {"        "}self.prev = self.next = None
                  <br />
                  <br />
                  <span className="text-indigo-400">class</span> <span className="text-blue-300">LRUCache</span>:
                  <br />
                  {"    "}<span className="text-indigo-400">def</span> <span className="text-blue-300">__init__</span>(self, capacity: int):
                  <br />
                  {"        "}self.cap = capacity
                  <br />
                  {"        "}self.map = {"{}"}
                  <br />
                  {"        "}self.head, self.tail = Node(0, 0), Node(0, 0)
                  <br />
                  {"        "}self.head.next = self.tail
                </pre>
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 font-mono">Test execution: 3/3 passed (18ms)</span>
                  <span className="text-emerald-400 font-medium">Output: SUCCESS</span>
                </div>
              </div>

              {/* Proctoring & AI Evaluation Telemetry */}
              <div className="lg:col-span-3 p-5 space-y-4 bg-[#080c14]">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <FiShield className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Proctoring HUD</span>
                </div>
                {/* Viewfinder Preview */}
                <div className="relative aspect-video rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-2 border border-emerald-500/40 rounded flex flex-col justify-between p-1">
                    <span className="text-[9px] font-mono text-emerald-400">CONFIDENCE: 98%</span>
                    <span className="text-[9px] font-mono text-emerald-400 self-end">FACE VERIFIED</span>
                  </div>
                  <FiMonitor className="w-6 h-6 text-slate-600" />
                </div>
                {/* Score meters */}
                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Algorithmic Efficiency</span>
                      <span className="text-slate-200 font-mono">9.2/10</span>
                    </div>
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 w-[92%] rounded-full" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Code Modularity</span>
                      <span className="text-slate-200 font-mono">8.8/10</span>
                    </div>
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 w-[88%] rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

const platformFeatures = [
  {
    icon: FiCpu,
    tag: 'Adaptive Engine',
    title: 'Context-Aware AI Interviewers',
    description: 'Generates rigorous, unscripted interview questions tailored to the exact role level, seniority, and round format.',
  },
  {
    icon: FiTerminal,
    tag: 'Sandbox Compiler',
    title: '30+ Languages Instant Execution',
    description: 'Code natively with real-time compilers for Python, JavaScript, TypeScript, Go, Rust, Java, C++, and auxiliary data file support.',
  },
  {
    icon: FiShield,
    tag: 'Biometric Integrity',
    title: 'Real-Time Proctoring & Compliance',
    description: 'Monitors your test session with face detection, tracks tab-switching, and prevents fullscreen exit to ensure fair conditions.',
  },
  {
    icon: FiMic,
    tag: 'Voice Intelligence',
    title: 'Live Voice Recording & STAR Analysis',
    description: 'Answer verbally. Your responses are transcribed and evaluated for structure and clarity.',
  },
  {
    icon: FiBarChart2,
    tag: 'Executive Rubrics',
    title: 'Senior Staff-Level Feedback Reports',
    description: 'Receive detailed feedback on your solutions, including improvement areas and performance scores.',
  },
  {
    icon: FiMessageSquare,
    tag: 'Coach Debrief',
    title: 'Post-Interview Interactive Coach Chat',
    description: 'Query your AI coach directly about feedback points, request refactored code patterns, or practice drill-downs.',
  },
];

function PlatformSection() {
  return (
    <section id="platform" className="py-24 sm:py-32 border-t border-slate-800/80 bg-[#070b14]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-16">
          <span className="text-xs font-mono uppercase tracking-wider text-indigo-400 font-semibold">
            Architected for Excellence
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mt-2 mb-4 font-display">
            A comprehensive terminal for modern technical hiring.
          </h2>
          <p className="text-slate-400 text-base leading-relaxed">
            Every feature is designed to mimic real interview conditions and evaluation standards from top engineering organizations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {platformFeatures.map((f, i) => (
            <div
              key={i}
              className="surface-card surface-card-hover rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                    <f.icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 uppercase tracking-wider">
                    {f.tag}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const roleTracks = [
  {
    title: 'Software Engineer',
    rounds: ['DSA & Algorithms', 'System Architecture', 'Code Refactoring', 'Concurrency'],
    focus: 'Data structures, time complexity optimization, API design, and clean abstraction.',
  },
  {
    title: 'Data Analyst & Scientist',
    rounds: ['SQL Optimization', 'EDA & Preprocessing', 'Statistical Modeling', 'ML Pipelines'],
    focus: 'Multi-table query performance, data hygiene, feature engineering, and inference design.',
  },
  {
    title: 'Product Manager',
    rounds: ['Product Strategy', 'Metrics & Analytics', 'Behavioral (STAR)', 'GTM Strategy'],
    focus: 'Framework-driven problem solving, prioritization, north-star metrics, and stakeholder alignment.',
  },
  {
    title: 'DevOps & Cloud Architect',
    rounds: ['CI/CD Pipelines', 'Infrastructure as Code', 'Cloud Observability', 'Security & Net'],
    focus: 'Reliability engineering, zero-downtime deployment, infrastructure resilience, and audit compliance.',
  },
];

function RoleTracksSection() {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <section id="roles" className="py-24 sm:py-32 border-t border-slate-800/80 bg-[#090d16]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-12">
          <span className="text-xs font-mono uppercase tracking-wider text-indigo-400 font-semibold">
            Targeted Specializations
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mt-2 mb-4 font-display">
            Calibrated question banks across core tech disciplines.
          </h2>
          <p className="text-slate-400 text-base leading-relaxed">
            Our AI interviewer dynamically tailors rubric expectations, coding templates, and follow-up prompts to the distinct demands of each role.
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 border-b border-slate-800 pb-4">
          {roleTracks.map((track, i) => (
            <button
              key={i}
              onClick={() => setActiveTab(i)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === i
                  ? 'bg-indigo-600 text-white shadow-subtle'
                  : 'bg-slate-900/60 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {track.title}
            </button>
          ))}
        </div>

        {/* Selected Track Details */}
        <div className="surface-card rounded-xl p-8 border border-slate-800">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <span className="text-xs font-mono uppercase text-indigo-400 font-semibold">
                Track Overview
              </span>
              <h3 className="text-2xl font-bold text-white mt-1 mb-3">
                {roleTracks[activeTab].title}
              </h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                {roleTracks[activeTab].focus}
              </p>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Launch practice session in this track
                <FiArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div>
              <span className="text-xs font-mono uppercase text-slate-400 font-semibold mb-3 block">
                Evaluated Competency Rounds
              </span>
              <div className="grid sm:grid-cols-2 gap-3">
                {roleTracks[activeTab].rounds.map((round, rIndex) => (
                  <div
                    key={rIndex}
                    className="p-3.5 rounded-lg bg-[#070b14] border border-slate-800 flex items-center gap-2.5"
                  >
                    <FiCheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-xs font-medium text-slate-200">{round}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const steps = [
  {
    step: '01',
    title: 'Configure Your Session Parameters',
    description: 'Select your target job role, interview round format, specific domain category, and custom timer duration.',
  },
  {
    step: '02',
    title: 'Biometric Pre-Flight Verification',
    description: 'Verify your camera, acoustic microphone input, and single-candidate presence before entering the proctored room.',
  },
  {
    step: '03',
    title: 'Live Practice & Execution',
    description: 'Solve real algorithmic problems in the code compiler or articulate behavioral responses via live speech-to-text.',
  },
  {
    step: '04',
    title: 'Receive Evaluation Report',
    description: 'Analyze comprehensive scoring rubrics, knowledge gap identification, ideal solutions, and debrief with your AI coach.',
  },
];

function WorkflowSection() {
  return (
    <section id="workflow" className="py-24 sm:py-32 border-t border-slate-800/80 bg-[#070b14]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-mono uppercase tracking-wider text-indigo-400 font-semibold">
            Methodology
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mt-2 mb-4 font-display">
            From setup to offer in four systematic steps.
          </h2>
          <p className="text-slate-400 text-base leading-relaxed">
            A frictionless, production-grade rehearsal environment designed to eliminate interview anxiety through structured repetition.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((s, i) => (
            <div
              key={i}
              className="surface-card rounded-xl p-6 border border-slate-800 flex flex-col justify-between"
            >
              <div>
                <span className="text-3xl font-extrabold font-mono text-slate-700 block mb-4">
                  {s.step}
                </span>
                <h3 className="text-base font-semibold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{s.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const faqs = [
  {
    q: 'How does the AI mock interview simulate a real interview?',
    a: 'HireReady uses advanced language models trained on standard industry rubrics. It assesses your responses for technical precision, time/space complexity, modularity, and structure. If your answer is incomplete, it asks adaptive follow-ups.',
  },
  {
    q: 'What happens during the biometric verification process?',
    a: 'Before entering the interview room, our client-side vision model verifies that your camera is active and exactly one candidate face is centered in the frame. Your microphone is also checked with real-time decibel analysis.',
  },
  {
    q: 'Can I upload datasets for Data Analyst or Data Science rounds?',
    a: 'Yes. For roles and categories involving data analysis, the code editor includes an auxiliary file attachment drawer supporting CSV, JSON, and text datasets that are passed directly to the execution runtime.',
  },
  {
    q: 'What languages and compilers are supported?',
    a: 'Over 30 programming languages are supported out of the box, including Python, JavaScript, TypeScript, Go, Rust, Java, C++, C, C#, Swift, Kotlin, PHP, Ruby, and Bash.',
  },
  {
    q: 'What anti-cheating mechanisms are enforced during interviews?',
    a: 'To mirror high-stakes assessment conditions, HireReady tracks continuous candidate visibility, detects multiple persons in camera view, enforces browser fullscreen mode, and flags tab switching with automated warnings.',
  },
  {
    q: 'Is my camera or microphone recording sent to external servers?',
    a: 'No. Biometric face detection is calculated entirely client-side using MediaPipe in your browser. Raw video is never stored or uploaded.',
  },
];

function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="py-24 sm:py-32 border-t border-slate-800/80 bg-[#090d16]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-16">
          <span className="text-xs font-mono uppercase tracking-wider text-indigo-400 font-semibold">
            Common Questions
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mt-2 mb-4 font-display">
            Frequently Asked Questions
          </h2>
          <p className="text-slate-400 text-base">
            Everything you need to know about the platform, proctoring, and interview formats.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="surface-card rounded-xl border border-slate-800 overflow-hidden"
            >
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="w-full flex items-center justify-between p-5 text-left text-sm font-semibold text-slate-100 hover:text-white transition-colors"
              >
                <span>{faq.q}</span>
                <FiChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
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
                    transition={{ duration: 0.2 }}
                  >
                    <div className="px-5 pb-5 text-sm text-slate-400 leading-relaxed border-t border-slate-800/60 pt-3">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="py-24 sm:py-28 border-t border-slate-800/80 bg-[#070b14] relative overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center relative z-10">
        <h2 className="text-3xl sm:text-5xl font-bold text-white mb-5 font-display tracking-tight">
          Ready to prepare for your next career milestone?
        </h2>
        <p className="text-base sm:text-lg text-slate-400 max-w-xl mx-auto mb-8 leading-relaxed">
          Create an account in seconds and start your first mock interview right away.
        </p>
        <Link
          to="/auth"
          className="inline-flex items-center gap-2 px-8 py-4 text-base font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-subtle hover:shadow transition-all"
        >
          Get Started with HireReady
          <FiArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#060910] py-12 text-slate-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          <div className="md:col-span-1 space-y-3">
            <BrandLogo size="sm" />
            <p className="text-slate-500 leading-relaxed">
              AI interview practice platform with proctoring and multi-language compiler support.
            </p>
            <div className="flex items-center gap-2 text-emerald-400 font-mono text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-indicator" />
              All Systems Operational
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3 font-mono">
              Role Tracks
            </h4>
            <ul className="space-y-2">
              <li>Software Engineer</li>
              <li>Frontend & Backend Developer</li>
              <li>Data Scientist & Analyst</li>
              <li>DevOps & Cloud Architect</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3 font-mono">
              Features
            </h4>
            <ul className="space-y-2">
              <li>Live Code Sandbox</li>
              <li>Speech-to-Text Transcription</li>
              <li>Biometric Anti-Cheat</li>
              <li>Performance Analytics</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3 font-mono">
              Legal & Privacy
            </h4>
            <ul className="space-y-2">
              <li>Privacy Architecture (Zero Video Upload)</li>
              <li>Terms of Assessment</li>
              <li>Security Disclosures</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-500">
          <p>&copy; {new Date().getFullYear()} HireReady. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Client-side vision powered by MediaPipe</span>
            <span>&bull;</span>
            <span>Compiler powered by Piston</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      <Navbar />
      <HeroSection />
      <PlatformSection />
      <RoleTracksSection />
      <WorkflowSection />
      <FAQSection />
      <CTASection />
      <Footer />
    </div>
  );
}
