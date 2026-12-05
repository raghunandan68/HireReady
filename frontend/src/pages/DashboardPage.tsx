import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { historyAPI, InterviewHistory } from '../services/api';
import { useInterview, InterviewConfig } from '../context/InterviewContext';
import toast from 'react-hot-toast';
import {
  FiLogOut, FiPlay, FiClock, FiTarget, FiCode, FiBriefcase,
  FiChevronDown, FiChevronUp, FiUser, FiBarChart2, FiAlertTriangle,
  FiCheckCircle, FiShield, FiMic, FiSearch, FiSliders
} from 'react-icons/fi';
import BrandLogo from '../components/BrandLogo';

const ROLES = [
  'Software Engineer', 'Data Analyst', 'Product Manager', 'Data Scientist',
  'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'DevOps Engineer',
  'ML Engineer', 'Cloud Architect', 'Mobile Developer', 'QA Engineer',
];

const ROUNDS = [
  'Technical Round', 'HR Round', 'Behavioral Round', 'Managerial Round',
  'System Design Round', 'Coding Challenge Round', 'Case Study Round', 'Peer Review Round',
];

const CATEGORIES = [
  'DSA', 'Logic & Math', 'Project-based Scenario', 'System Design',
  'Database & SQL', 'API Design', 'Code Review & Refactoring', 'Debugging & Optimization',
  'Object-Oriented Design', 'Behavioral (STAR Method)', 'Situational Judgment',
  'Conflict Resolution', 'Leadership & Teamwork', 'Culture Fit',
  'Case Study & Problem Solving', 'Market Sizing & Estimation', 'Business Strategy',
  'Technical Documentation',
  'Data Preprocessing', 'Exploratory Data Analysis', 'Statistical Analysis',
  'Data Visualization', 'SQL Queries & Optimization', 'Python for Data Analysis',
  'Business Acumen', 'Data Pipeline Design', 'Data Warehouse Architecture',
  'Statistical Modeling', 'ML Algorithms', 'Feature Engineering', 'Experiment Design',
  'ML Pipeline & MLOps', 'Model Training & Optimization', 'Model Deployment Architecture',
  'ML System Architecture', 'Model Serving & Inference',
  'Product Strategy', 'Roadmap Planning', 'User Research', 'Metrics & Analytics',
  'Stakeholder Management', 'Go-to-Market Strategy',
  'React & Frontend Architecture', 'CSS & Responsive Design', 'Browser Performance',
  'API Integration', 'Backend Architecture', 'Microservices',
  'Full Stack Integration', 'Database Design', 'Cloud Infrastructure',
  'CI/CD Pipelines', 'Infrastructure as Code', 'Monitoring & Observability',
  'Security & Compliance', 'Network Architecture',
  'Test Strategy', 'Automation Testing', 'Performance Testing', 'Bug Reporting',
  'Mobile UI/UX', 'App Architecture', 'Platform-specific Development',
];

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

const TIMER_OPTIONS: { label: string; value: number | null }[] = [
  { label: '2 Minutes', value: 120 },
  { label: '3 Minutes', value: 180 },
  { label: '5 Minutes', value: 300 },
  { label: '7 Minutes', value: 420 },
  { label: '10 Minutes', value: 600 },
  { label: '15 Minutes', value: 900 },
  { label: '20 Minutes', value: 1200 },
  { label: '25 Minutes', value: 1500 },
  { label: '30 Minutes', value: 1800 },
  { label: '45 Minutes', value: 2700 },
  { label: '60 Minutes', value: 3600 },
  { label: 'No Timer', value: null },
];

const ROUND_CATEGORIES: Record<string, string[]> = {
  'Technical Round': [
    'DSA', 'Logic & Math', 'System Design',
    'Database & SQL', 'API Design', 'Code Review & Refactoring', 'Debugging & Optimization',
    'Object-Oriented Design',
  ],
  'HR Round': [
    'Behavioral (STAR Method)', 'Situational Judgment', 'Conflict Resolution',
    'Leadership & Teamwork', 'Culture Fit',
  ],
  'Behavioral Round': [
    'Behavioral (STAR Method)', 'Situational Judgment', 'Conflict Resolution',
    'Leadership & Teamwork', 'Culture Fit',
  ],
  'Managerial Round': [
    'Leadership & Teamwork', 'Conflict Resolution', 'Business Strategy',
    'Case Study & Problem Solving', 'Situational Judgment',
  ],
  'System Design Round': [
    'System Design', 'API Design', 'Database & SQL', 'Project-based Scenario',
  ],
  'Coding Challenge Round': [
    'DSA', 'Logic & Math', 'Debugging & Optimization',
    'Code Review & Refactoring',
  ],
  'Case Study Round': [
    'Case Study & Problem Solving', 'Market Sizing & Estimation', 'Business Strategy',
    'Project-based Scenario',
  ],
  'Peer Review Round': [
    'Code Review & Refactoring', 'Technical Documentation', 'System Design',
    'Object-Oriented Design',
  ],
};

const ROLE_ROUND_CATEGORIES: Record<string, Record<string, string[]>> = {
  'Data Analyst': {
    'Technical Round': [
      'Data Preprocessing', 'Exploratory Data Analysis', 'Statistical Analysis',
      'SQL Queries & Optimization', 'Data Visualization', 'Python for Data Analysis', 'Business Acumen',
    ],
    'System Design Round': ['Data Pipeline Design', 'Data Warehouse Architecture', 'Database & SQL'],
    'Coding Challenge Round': ['SQL Queries & Optimization', 'Python for Data Analysis', 'Data Preprocessing'],
    'Case Study Round': ['Case Study & Problem Solving', 'Business Acumen', 'Data Visualization', 'Metrics & Analytics'],
    'Peer Review Round': ['SQL Queries & Optimization', 'Python for Data Analysis', 'Data Visualization'],
  },
  'Data Scientist': {
    'Technical Round': [
      'Statistical Modeling', 'ML Algorithms', 'Feature Engineering',
      'Exploratory Data Analysis', 'Data Preprocessing', 'Experiment Design',
    ],
    'System Design Round': ['ML System Architecture', 'Data Pipeline Design', 'Model Deployment Architecture'],
    'Coding Challenge Round': ['ML Algorithms', 'Statistical Modeling', 'Python for Data Analysis', 'Feature Engineering'],
    'Case Study Round': ['Case Study & Problem Solving', 'Statistical Modeling', 'Business Acumen', 'Metrics & Analytics'],
    'Peer Review Round': ['ML Algorithms', 'Statistical Modeling', 'Feature Engineering'],
  },
  'ML Engineer': {
    'Technical Round': [
      'ML Pipeline & MLOps', 'Model Training & Optimization', 'Feature Engineering',
      'ML Algorithms', 'System Design', 'API Design',
    ],
    'System Design Round': ['ML System Architecture', 'Model Serving & Inference', 'Model Deployment Architecture', 'API Design'],
    'Coding Challenge Round': ['ML Algorithms', 'ML Pipeline & MLOps', 'Model Training & Optimization', 'Debugging & Optimization'],
    'Case Study Round': ['Case Study & Problem Solving', 'ML Pipeline & MLOps', 'Business Acumen'],
    'Peer Review Round': ['ML Pipeline & MLOps', 'Model Training & Optimization', 'Code Review & Refactoring'],
  },
  'Product Manager': {
    'Technical Round': ['Product Strategy', 'Metrics & Analytics', 'Business Acumen'],
    'Managerial Round': ['Product Strategy', 'Roadmap Planning', 'Stakeholder Management', 'Leadership & Teamwork'],
    'Case Study Round': ['Case Study & Problem Solving', 'Market Sizing & Estimation', 'Go-to-Market Strategy', 'Product Strategy'],
    'HR Round': ['Behavioral (STAR Method)', 'Leadership & Teamwork', 'Culture Fit', 'Conflict Resolution'],
    'Behavioral Round': ['Behavioral (STAR Method)', 'Situational Judgment', 'Leadership & Teamwork', 'Culture Fit'],
    'Peer Review Round': ['User Research', 'Metrics & Analytics', 'Product Strategy'],
  },
  'Frontend Developer': {
    'Technical Round': [
      'DSA', 'React & Frontend Architecture', 'CSS & Responsive Design',
      'Browser Performance', 'API Design', 'Debugging & Optimization',
    ],
    'System Design Round': ['System Design', 'API Design', 'Browser Performance', 'React & Frontend Architecture'],
    'Coding Challenge Round': ['DSA', 'React & Frontend Architecture', 'Debugging & Optimization', 'CSS & Responsive Design'],
    'Peer Review Round': ['Code Review & Refactoring', 'React & Frontend Architecture', 'Browser Performance'],
  },
  'Backend Developer': {
    'Technical Round': [
      'DSA', 'System Design', 'Database & SQL', 'API Design',
      'Microservices', 'Debugging & Optimization',
    ],
    'System Design Round': ['System Design', 'Microservices', 'Database & SQL', 'API Design'],
    'Coding Challenge Round': ['DSA', 'Database & SQL', 'API Design', 'Debugging & Optimization'],
    'Peer Review Round': ['Code Review & Refactoring', 'System Design', 'Database & SQL'],
  },
  'Full Stack Developer': {
    'Technical Round': [
      'DSA', 'System Design', 'Database & SQL', 'API Design',
      'React & Frontend Architecture', 'Backend Architecture', 'Debugging & Optimization',
    ],
    'System Design Round': ['System Design', 'API Design', 'Database & SQL', 'Full Stack Integration'],
    'Coding Challenge Round': ['DSA', 'API Design', 'Database & SQL', 'Debugging & Optimization'],
    'Peer Review Round': ['Code Review & Refactoring', 'Full Stack Integration', 'System Design'],
  },
  'DevOps Engineer': {
    'Technical Round': [
      'CI/CD Pipelines', 'Infrastructure as Code', 'Cloud Infrastructure',
      'Monitoring & Observability', 'System Design', 'Security & Compliance',
    ],
    'System Design Round': ['Cloud Infrastructure', 'CI/CD Pipelines', 'Monitoring & Observability', 'System Design'],
    'Coding Challenge Round': ['Infrastructure as Code', 'CI/CD Pipelines', 'Debugging & Optimization'],
    'Peer Review Round': ['Code Review & Refactoring', 'Infrastructure as Code', 'Security & Compliance'],
  },
  'Cloud Architect': {
    'Technical Round': [
      'Cloud Infrastructure', 'System Design', 'Network Architecture',
      'Security & Compliance', 'Infrastructure as Code', 'Monitoring & Observability',
    ],
    'System Design Round': ['Cloud Infrastructure', 'Network Architecture', 'System Design', 'Security & Compliance'],
    'Coding Challenge Round': ['Infrastructure as Code', 'Cloud Infrastructure', 'Debugging & Optimization'],
    'Peer Review Round': ['Cloud Infrastructure', 'Security & Compliance', 'Technical Documentation'],
  },
  'Mobile Developer': {
    'Technical Round': [
      'DSA', 'Mobile UI/UX', 'App Architecture', 'Platform-specific Development',
      'API Design', 'Debugging & Optimization',
    ],
    'System Design Round': ['App Architecture', 'System Design', 'API Design', 'Platform-specific Development'],
    'Coding Challenge Round': ['DSA', 'App Architecture', 'Debugging & Optimization', 'Platform-specific Development'],
    'Peer Review Round': ['Code Review & Refactoring', 'App Architecture', 'Mobile UI/UX'],
  },
  'QA Engineer': {
    'Technical Round': [
      'Test Strategy', 'Automation Testing', 'Performance Testing',
      'Bug Reporting', 'Debugging & Optimization', 'Database & SQL',
    ],
    'System Design Round': ['Test Strategy', 'Automation Testing', 'System Design'],
    'Coding Challenge Round': ['Automation Testing', 'Debugging & Optimization', 'DSA'],
    'Peer Review Round': ['Code Review & Refactoring', 'Test Strategy', 'Bug Reporting'],
  },
  'Software Engineer': {
    'Technical Round': [
      'DSA', 'System Design', 'Database & SQL', 'API Design',
      'Code Review & Refactoring', 'Debugging & Optimization', 'Object-Oriented Design',
    ],
    'System Design Round': ['System Design', 'API Design', 'Database & SQL'],
    'Coding Challenge Round': ['DSA', 'Logic & Math', 'Debugging & Optimization', 'Code Review & Refactoring'],
    'Peer Review Round': ['Code Review & Refactoring', 'Technical Documentation', 'System Design', 'Object-Oriented Design'],
  },
};

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { setConfig, resetInterview } = useInterview();
  const navigate = useNavigate();

  const [history, setHistory] = useState<InterviewHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [role, setRole] = useState(ROLES[0]);
  const [roundType, setRoundType] = useState(ROUNDS[0]);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [difficulty, setDifficulty] = useState('Medium');
  const [timerLabel, setTimerLabel] = useState('10 Minutes');

  const availableCategories =
    ROLE_ROUND_CATEGORIES[role]?.[roundType] ||
    ROUND_CATEGORIES[roundType] ||
    CATEGORIES;

  useEffect(() => {
    if (!availableCategories.includes(category)) {
      setCategory(availableCategories[0]);
    }
  }, [roundType, role]);

  useEffect(() => {
    if (user) {
      setLoadingHistory(true);
      historyAPI.getHistory(user.id)
        .then((data) => {
          const seen = new Set<string>();
          const unique = data.filter((entry) => {
            const key = `${entry.role}|${entry.round_type}|${entry.question}|${entry.user_answer}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          setHistory(unique);
        })
        .catch(() => toast.error('Failed to load history'))
        .finally(() => setLoadingHistory(false));
    }
  }, [user]);

  const handleStart = () => {
    const timerValue = TIMER_OPTIONS.find((t) => t.label === timerLabel)?.value ?? null;
    const config: InterviewConfig = {
      role,
      roundType,
      difficulty,
      category,
      timerSeconds: timerValue,
    };
    resetInterview();
    setConfig(config);
    navigate('/verification');
  };

  const isTechnicalRound = roundType.includes('Technical') || roundType.includes('Coding');

  const filteredHistory = history.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.role.toLowerCase().includes(q) ||
      item.round_type.toLowerCase().includes(q) ||
      item.question.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      {/* Top Navigation */}
      <header className="nav-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[11px] font-mono text-slate-400 bg-slate-900 border border-slate-800">
              CANDIDATE STUDIO
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* User Info */}
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800">
              <div className="w-6 h-6 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-xs font-semibold text-indigo-300">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
              <span className="text-xs font-medium text-slate-200 hidden sm:block">
                {user?.full_name}
              </span>
            </div>

            {/* Analytics Shortcut */}
            <button
              onClick={() => navigate('/analytics')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 hover:text-white transition-colors"
              title="View Analytics"
            >
              <FiBarChart2 className="w-4 h-4 text-indigo-400" />
              <span className="hidden sm:inline">Analytics</span>
            </button>

            {/* Logout Trigger */}
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-rose-400 transition-colors"
              title="Sign Out"
            >
              <FiLogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          {/* Header Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white font-display">
                Welcome back, {user?.full_name?.split(' ')[0] || 'Candidate'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Configure your mock session constraints or review past interview summaries.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-indicator" />
                TOTAL SESSIONS: <strong className="text-white">{history.length}</strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Session Configuration Studio */}
            <div className="lg:col-span-8 space-y-6">
              <div className="surface-card rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-elevated">
                <div className="flex items-center justify-between pb-5 border-b border-slate-800/80 mb-6">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                      <FiSliders className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-white">Interview Configuration</h2>
                      <p className="text-xs text-slate-400">Configure parameters for your practice session</p>
                    </div>
                  </div>

                  <span className="text-[11px] font-mono text-slate-500 uppercase tracking-wider">
                    STEP 1 OF 2
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  {/* Job Role */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <FiBriefcase className="w-3.5 h-3.5 text-indigo-400" />
                      Job Role Track
                    </label>
                    <div className="relative">
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full appearance-none px-3.5 py-2.5 bg-[#070b14] border border-slate-700/80 rounded-lg text-white text-xs sm:text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors pr-9"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                    </div>
                  </div>

                  {/* Interview Round */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <FiTarget className="w-3.5 h-3.5 text-indigo-400" />
                      Interview Format
                    </label>
                    <div className="relative">
                      <select
                        value={roundType}
                        onChange={(e) => setRoundType(e.target.value)}
                        className="w-full appearance-none px-3.5 py-2.5 bg-[#070b14] border border-slate-700/80 rounded-lg text-white text-xs sm:text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors pr-9"
                      >
                        {ROUNDS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                    </div>
                  </div>

                  {/* Question Focus Category */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <FiCode className="w-3.5 h-3.5 text-indigo-400" />
                      Domain Focus Category
                    </label>
                    <div className="relative">
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full appearance-none px-3.5 py-2.5 bg-[#070b14] border border-slate-700/80 rounded-lg text-white text-xs sm:text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors pr-9"
                      >
                        {availableCategories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                    </div>
                  </div>

                  {/* Session Duration */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <FiClock className="w-3.5 h-3.5 text-indigo-400" />
                      Session Time Limit
                    </label>
                    <div className="relative">
                      <select
                        value={timerLabel}
                        onChange={(e) => setTimerLabel(e.target.value)}
                        className="w-full appearance-none px-3.5 py-2.5 bg-[#070b14] border border-slate-700/80 rounded-lg text-white text-xs sm:text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors pr-9"
                      >
                        {TIMER_OPTIONS.map((t) => (
                          <option key={t.label} value={t.label}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Difficulty Selector Chips */}
                <div className="mt-6 pt-5 border-t border-slate-800/80">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-slate-300">
                      Difficulty Level
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {difficulty === 'Easy' && 'Entry & Foundational concepts'}
                      {difficulty === 'Medium' && 'Standard industry benchmark'}
                      {difficulty === 'Hard' && 'Staff & Principal level complexity'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {DIFFICULTIES.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDifficulty(d)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all border ${
                          difficulty === d
                            ? d === 'Easy'
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40 shadow-subtle'
                              : d === 'Medium'
                              ? 'bg-amber-500/15 text-amber-400 border-amber-500/40 shadow-subtle'
                              : 'bg-rose-500/15 text-rose-400 border-rose-500/40 shadow-subtle'
                            : 'bg-[#070b14] text-slate-400 border-slate-800 hover:border-slate-700 hover:text-white'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Launch Button */}
                <button
                  type="button"
                  onClick={handleStart}
                  className="w-full mt-7 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-subtle hover:shadow transition-all flex items-center justify-center gap-2 text-sm group"
                >
                  <FiPlay className="w-4 h-4 fill-white" />
                  <span>Proceed to Hardware Verification</span>
                </button>
              </div>
            </div>

            {/* Right: Environment & Guidelines Panel */}
            <div className="lg:col-span-4 space-y-6">
              {/* Readiness Panel */}
              <div className="surface-card rounded-2xl p-6 border border-slate-800 shadow-elevated">
                <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold mb-4 flex items-center gap-2">
                  <FiShield className="w-4 h-4 text-indigo-400" />
                  Active Session Profile
                </h3>

                <div className="space-y-3.5 text-xs text-slate-300">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
                    <span className="text-slate-500">Evaluation Engine:</span>
                    <span className="font-mono text-slate-200">
                      {isTechnicalRound ? 'Code Compiler (30+ Lang)' : 'STAR Speech-to-Text'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
                    <span className="text-slate-500">Biometric Proctoring:</span>
                    <span className="font-mono text-emerald-400">MediaPipe Vision</span>
                  </div>

                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
                    <span className="text-slate-500">Anti-Cheat Enforcement:</span>
                    <span className="font-mono text-slate-200">Fullscreen & Focus</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Post-Session Debrief:</span>
                    <span className="font-mono text-slate-200">AI Coach Interactive</span>
                  </div>
                </div>
              </div>

              {/* Tips for High Scoring */}
              <div className="surface-card rounded-2xl p-6 border border-slate-800">
                <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold mb-3">
                  Rubric Recommendations
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-400 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-400 font-bold">&bull;</span>
                    <span>State your approach and space/time complexity before typing code.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-400 font-bold">&bull;</span>
                    <span>For behavioral questions, structure responses using Situation, Task, Action, Result.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-400 font-bold">&bull;</span>
                    <span>Keep your camera visible to avoid monitoring alerts.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Past Sessions History Section */}
          <div className="mt-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold text-white font-display">
                  Past Assessment History
                </h2>
                <p className="text-xs text-slate-400">
                  Review complete transcripts, code solutions, and AI feedback reports.
                </p>
              </div>

              {history.length > 0 && (
                <div className="relative w-full sm:w-64">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search past sessions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-[#090d16] border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-600 focus:border-indigo-500"
                  />
                </div>
              )}
            </div>

            <div className="surface-card rounded-2xl p-6 border border-slate-800 shadow-elevated">
              {loadingHistory ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 rounded-xl shimmer" />
                  ))}
                </div>
              ) : history.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <FiBarChart2 className="w-10 h-10 mx-auto mb-3 opacity-40 text-slate-600" />
                  <p className="text-sm font-medium text-slate-400">No mock sessions recorded yet</p>
                  <p className="text-xs text-slate-600 mt-1">Configure your parameters above to launch your first interview.</p>
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs">
                  No sessions match your search criteria.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredHistory.map((entry) => {
                    const isExpanded = expandedId === entry.id;
                    const dateFormatted = new Date(entry.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    });

                    return (
                      <div
                        key={entry.id}
                        className="rounded-xl border border-slate-800/80 bg-[#070b14] overflow-hidden transition-colors"
                      >
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between hover:bg-slate-900/60 transition-colors text-left"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-400 shrink-0 font-mono">
                              {entry.role.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-white font-medium text-xs sm:text-sm truncate">
                                {entry.role}
                              </p>
                              <p className="text-slate-500 text-[11px] font-mono">
                                {entry.round_type} &bull; {dateFormatted}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
                              {isExpanded ? 'Hide Report' : 'Inspect Report'}
                            </span>
                            {isExpanded ? (
                              <FiChevronUp className="w-4 h-4 text-slate-400" />
                            ) : (
                              <FiChevronDown className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                        </button>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="px-4 sm:px-5 pb-5 border-t border-slate-800/80 bg-[#090d16]"
                            >
                              <div className="pt-4 space-y-4 text-xs">
                                <div>
                                  <span className="font-mono uppercase text-[10px] tracking-wider text-slate-500 block mb-1">
                                    Assessed Question:
                                  </span>
                                  <p className="text-slate-200 leading-relaxed bg-[#070b14] p-3 rounded-lg border border-slate-800">
                                    {entry.question}
                                  </p>
                                </div>

                                <div>
                                  <span className="font-mono uppercase text-[10px] tracking-wider text-slate-500 block mb-1">
                                    Candidate Submission:
                                  </span>
                                  {entry.round_type?.includes('Technical') ? (
                                    <pre className="bg-[#060910] p-3 rounded-lg border border-slate-800 text-slate-300 font-mono overflow-x-auto whitespace-pre-wrap text-xs leading-5">
                                      {entry.user_answer}
                                    </pre>
                                  ) : (
                                    <p className="text-slate-300 leading-relaxed bg-[#070b14] p-3 rounded-lg border border-slate-800">
                                      {entry.user_answer}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  <span className="font-mono uppercase text-[10px] tracking-wider text-indigo-400 block mb-1">
                                    AI Evaluation Report:
                                  </span>
                                  <div className="text-slate-300 leading-relaxed bg-[#070b14] p-3.5 rounded-lg border border-slate-800 whitespace-pre-wrap font-sans">
                                    {entry.feedback_report}
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </main>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
            onClick={() => setShowLogoutConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="surface-card rounded-2xl p-6 max-w-sm w-full text-center border border-slate-800 shadow-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-4 text-rose-400">
                <FiAlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1.5 font-display">Sign Out</h3>
              <p className="text-slate-400 text-xs mb-6 leading-relaxed">
                Are you sure you want to exit your candidate session? You can sign back in anytime.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-2 px-3 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/auth');
                  }}
                  className="flex-1 py-2 px-3 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold transition-colors shadow-subtle"
                >
                  Confirm Sign Out
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
