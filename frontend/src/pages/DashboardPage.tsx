import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { historyAPI, InterviewHistory } from '../services/api';
import { useInterview, InterviewConfig } from '../context/InterviewContext';
import toast from 'react-hot-toast';
import {
  FiLogOut, FiPlay, FiClock, FiTarget, FiCode, FiBriefcase,
  FiChevronDown, FiChevronUp, FiUser, FiCpu, FiBarChart2
} from 'react-icons/fi';

const ROLES = [
  'Software Engineer', 'Data Analyst', 'Product Manager', 'Data Scientist',
  'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'DevOps Engineer',
];
const ROUNDS = ['Technical Round', 'HR Round', 'Behavioral Round'];
const CATEGORIES = ['DSA (LeetCode Style)', 'Logic & Math', 'Project-based Scenario', 'System Design'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const TIMER_OPTIONS: { label: string; value: number | null }[] = [
  { label: '5 Minutes', value: 300 },
  { label: '10 Minutes', value: 600 },
  { label: '15 Minutes', value: 900 },
  { label: '20 Minutes', value: 1200 },
  { label: 'No Timer', value: null },
];

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { setConfig, resetInterview } = useInterview();
  const navigate = useNavigate();
  const [history, setHistory] = useState<InterviewHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [role, setRole] = useState(ROLES[0]);
  const [roundType, setRoundType] = useState(ROUNDS[0]);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [difficulty, setDifficulty] = useState('Medium');
  const [timerLabel, setTimerLabel] = useState('10 Minutes');

  useEffect(() => {
    if (user && !user.is_guest) {
      setLoadingHistory(true);
      historyAPI.getHistory(user.id)
        .then(setHistory)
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
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center">
              <FiCpu className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold gradient-text hidden sm:block">AI Interview Coach</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-dark-300">
              <div className="w-8 h-8 rounded-full bg-primary-600/20 flex items-center justify-center">
                <FiUser className="w-4 h-4 text-primary-400" />
              </div>
              <span className="text-sm font-medium hidden sm:block">{user?.full_name}</span>
            </div>
            <button
              onClick={() => { logout(); navigate('/auth'); }}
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
              {user?.is_guest ? 'Guest mode - history will not be saved' : 'Set up your next practice session'}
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
                        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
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
                    <span className="text-white font-semibold">{user?.is_guest ? 'N/A' : history.length}</span>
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
          {!user?.is_guest && (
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
          )}
        </motion.div>
      </main>
    </div>
  );
}
