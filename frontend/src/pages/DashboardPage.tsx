import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { historyAPI, InterviewHistory } from '../services/api';
import { useInterview, InterviewConfig } from '../context/InterviewContext';
import toast from 'react-hot-toast';
import {
  FiLogOut, FiPlay, FiClock, FiTarget, FiCode, FiBriefcase,
  FiChevronDown, FiChevronUp, FiUser, FiCpu, FiBarChart2, FiAlertTriangle, FiX
} from 'react-icons/fi';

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

  const [role, setRole] = useState(ROLES[0]);
  const [roundType, setRoundType] = useState(ROUNDS[0]);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [difficulty, setDifficulty] = useState('Medium');
  const [timerLabel, setTimerLabel] = useState('10 Minutes');

  const availableCategories = ROLE_ROUND_CATEGORIES[role]?.[roundType]
    || ROUND_CATEGORIES[roundType]
    || CATEGORIES;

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
    const timerValue = TIMER_OPTIONS.find(t => t.label === timerLabel)?.value ?? null;
    const config: InterviewConfig = { role, roundType, difficulty, category, timerSeconds: timerValue };
    resetInterview();
    setConfig(config);
    navigate('/verification');
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass border-b border-dark-700/50 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 via-purple-500 to-primary-600 flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
              <svg viewBox="0 0 40 40" fill="none" className="w-6 h-6 relative z-10">
                <rect x="8" y="10" width="4" height="20" rx="2" fill="white"/>
                <rect x="28" y="10" width="4" height="20" rx="2" fill="white"/>
                <rect x="8" y="18" width="24" height="4" rx="2" fill="white"/>
                <circle cx="34" cy="8" r="3" fill="#fbbf24" opacity="0.9"/>
                <circle cx="6" cy="32" r="2" fill="#34d399" opacity="0.8"/>
              </svg>
            </div>
            <h1 className="text-xl font-bold gradient-text hidden sm:block">HireReady</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-dark-300">
              <div className="w-8 h-8 rounded-full bg-primary-600/20 flex items-center justify-center">
                <FiUser className="w-4 h-4 text-primary-400" />
              </div>
              <span className="text-sm font-medium hidden sm:block">{user?.full_name}</span>
            </div>
              <button
                onClick={() => navigate('/analytics')}
                className="p-2 rounded-lg hover:bg-dark-800 text-dark-400 hover:text-white transition-colors"
                title="Analytics"
              >
                <FiBarChart2 className="w-5 h-5" />
              </button>
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="p-2 rounded-lg hover:bg-dark-800 text-dark-400 hover:text-white transition-colors"
              title="Logout"
            >
              <FiLogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          {/* Welcome */}
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
              Welcome back, <span className="gradient-text">{user?.full_name || 'User'}</span>
            </h2>
            <p className="text-dark-400">
              Set up your next practice session
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Config Panel */}
            <div className="lg:col-span-2">
              <div className="glass rounded-2xl p-6 sm:p-8">
                <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <FiPlay className="w-5 h-5 text-primary-400" />
                  Start New Interview
                </h3>
                <div className="grid sm:grid-cols-2 gap-6">
                  {/* Role */}
                  <div>
                    <label className="block text-sm font-medium text-dark-300 mb-2 flex items-center gap-2">
                      <FiBriefcase className="w-4 h-4" /> Job Role
                    </label>
                    <div className="relative">
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full appearance-none px-4 py-3 bg-dark-900/50 border border-dark-700 rounded-xl text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all pr-10"
                      >
                        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                      <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400 pointer-events-none" />
                    </div>
                  </div>

                  {/* Round Type */}
                  <div>
                    <label className="block text-sm font-medium text-dark-300 mb-2 flex items-center gap-2">
                      <FiTarget className="w-4 h-4" /> Interview Round
                    </label>
                    <div className="relative">
                      <select
                        value={roundType}
                        onChange={(e) => setRoundType(e.target.value)}
                        className="w-full appearance-none px-4 py-3 bg-dark-900/50 border border-dark-700 rounded-xl text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all pr-10"
                      >
                        {ROUNDS.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                      <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400 pointer-events-none" />
                    </div>
                  </div>

                  {/* Timer */}
                  <div>
                    <label className="block text-sm font-medium text-dark-300 mb-2 flex items-center gap-2">
                      <FiClock className="w-4 h-4" /> Timer
                    </label>
                    <div className="relative">
                      <select
                        value={timerLabel}
                        onChange={(e) => setTimerLabel(e.target.value)}
                        className="w-full appearance-none px-4 py-3 bg-dark-900/50 border border-dark-700 rounded-xl text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all pr-10"
                      >
                        {TIMER_OPTIONS.map((t) => <option key={t.label} value={t.label}>{t.label}</option>)}
                      </select>
                      <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400 pointer-events-none" />
                    </div>
                  </div>

                  {/* Category */}
                  <div>
                    <label className="block text-sm font-medium text-dark-300 mb-2 flex items-center gap-2">
                      <FiCode className="w-4 h-4" /> Question Category
                    </label>
                    <div className="relative">
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full appearance-none px-4 py-3 bg-dark-900/50 border border-dark-700 rounded-xl text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all pr-10"
                      >
                        {availableCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Difficulty */}
                <div className="mt-6">
                  <label className="block text-sm font-medium text-dark-300 mb-3">Difficulty Level</label>
                  <div className="flex gap-3">
                    {DIFFICULTIES.map((d) => (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
                          difficulty === d
                            ? d === 'Easy' ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                              : d === 'Medium' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                              : 'bg-red-500/20 text-red-400 border border-red-500/30'
                            : 'bg-dark-800/50 text-dark-400 border border-dark-700 hover:border-dark-600'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Start Button */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleStart}
                  className="w-full mt-8 py-4 bg-gradient-to-r from-primary-600 to-purple-600 hover:from-primary-500 hover:to-purple-500 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2 text-lg"
                >
                  <FiPlay className="w-5 h-5" />
                  Start Interview
                </motion.button>
              </div>
            </div>

            {/* Stats Sidebar */}
            <div className="space-y-6">
              {/* Quick Stats */}
              <div className="glass rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <FiBarChart2 className="w-4 h-4" /> Quick Stats
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-dark-400 text-sm">Total Interviews</span>
                    <span className="text-white font-semibold">{history.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-dark-400 text-sm">This Session</span>
                    <span className="text-primary-400 font-semibold">Active</span>
                  </div>
                </div>
              </div>

              {/* Tips */}
              <div className="glass rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider mb-4">Pro Tips</h3>
                <div className="space-y-3">
                  {[
                    'Ensure good lighting for face detection',
                    'Keep your camera at eye level',
                    'Speak clearly for voice transcription',
                    'Practice under timed conditions',
                  ].map((tip, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-dark-400">
                      <span className="text-primary-400 mt-0.5">•</span>
                      {tip}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* History */}
          <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-8"
            >
              <div className="glass rounded-2xl p-6 sm:p-8">
                <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <FiBarChart2 className="w-5 h-5 text-primary-400" />
                  Past Interviews
                </h3>
                {loadingHistory ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-16 rounded-xl shimmer" />
                    ))}
                  </div>
                ) : history.length === 0 ? (
                  <div className="text-center py-12 text-dark-500">
                    <FiBarChart2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>No interviews yet. Start your first one above!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {history.map((entry) => (
                      <div key={entry.id} className="bg-dark-900/30 rounded-xl border border-dark-700/50 overflow-hidden">
                        <button
                          onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                          className="w-full px-5 py-4 flex items-center justify-between hover:bg-dark-800/30 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-lg bg-primary-600/20 flex items-center justify-center text-sm font-bold text-primary-400">
                              {entry.role.charAt(0)}
                            </div>
                            <div className="text-left">
                              <p className="text-white font-medium text-sm">{entry.role}</p>
                              <p className="text-dark-400 text-xs">{entry.round_type} • {entry.created_at.slice(0, 10)}</p>
                            </div>
                          </div>
                          {expandedId === entry.id ? <FiChevronUp className="w-4 h-4 text-dark-400" /> : <FiChevronDown className="w-4 h-4 text-dark-400" />}
                        </button>
                        {expandedId === entry.id && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            className="px-5 pb-4 border-t border-dark-700/30"
                          >
                            <div className="pt-4 space-y-3">
                              <div>
                                <p className="text-xs font-medium text-dark-500 mb-1">Questions</p>
                                <p className="text-dark-200 text-sm whitespace-pre-wrap">{entry.question}</p>
                              </div>
                              <div>
                                <p className="text-xs font-medium text-dark-500 mb-1">Your Answers</p>
                                {entry.round_type?.includes('Technical') ? (
                                  <pre className="bg-dark-950 rounded-lg p-3 text-sm text-dark-200 overflow-x-auto font-mono">{entry.user_answer}</pre>
                                ) : (
                                  <p className="text-dark-200 text-sm whitespace-pre-wrap">{entry.user_answer}</p>
                                )}
                              </div>
                              <div>
                                <p className="text-xs font-medium text-dark-500 mb-1">AI Feedback</p>
                                <div className="text-dark-200 text-sm whitespace-pre-wrap">{entry.feedback_report}</div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
        </motion.div>
      </main>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
            onClick={() => setShowLogoutConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="glass rounded-2xl p-8 max-w-sm w-full text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-14 h-14 rounded-full bg-red-500/15 flex items-center justify-center mx-auto mb-5">
                <FiAlertTriangle className="w-7 h-7 text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Logout</h3>
              <p className="text-dark-400 text-sm mb-6">Are you sure you want to logout?</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-2.5 border border-dark-600 hover:border-dark-500 text-dark-300 hover:text-white rounded-xl font-medium transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => { logout(); navigate('/auth'); }}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl font-semibold transition-all"
                >
                  Logout
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
