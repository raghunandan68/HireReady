import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { historyAPI, InterviewHistory } from '../services/api';
import toast from 'react-hot-toast';
import {
  FiArrowLeft, FiBarChart2, FiTrendingUp, FiTarget,
  FiClock, FiBriefcase, FiAward, FiCalendar
} from 'react-icons/fi';

function extractScore(feedback: string): number | null {
  if (!feedback) return null;

  const patterns = [
    /(\d+(?:\.\d+)?)\s*\/\s*10/i,
    /(\d+(?:\.\d+)?)\s*out\s*of\s*10/i,
    /score[:\s]*(\d+(?:\.\d+)?)/i,
    /overall\s*(?:score)?[:\s]*(\d+(?:\.\d+)?)/i,
    /performance[:\s]*(\d+(?:\.\d+)?)/i,
    /rated?\s*(\d+(?:\.\d+)?)\s*\/?\s*(?:out\s*of\s*)?10/i,
    /(\d+(?:\.\d+)?)\s*(?:\/\s*10|points?\s*out\s*of\s*10)/i,
  ];

  for (const pattern of patterns) {
    const match = feedback.match(pattern);
    if (match) {
      const score = parseFloat(match[1]);
      if (score >= 0 && score <= 10) return score;
    }
  }

  return null;
}

function countByField(data: InterviewHistory[], field: keyof InterviewHistory): Record<string, number> {
  const counts: Record<string, number> = {};
  data.forEach((item) => {
    const key = item[field] || 'Unknown';
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
}

function getWeeklyData(data: InterviewHistory[]): { week: string; count: number }[] {
  const now = new Date();
  const weeks: { week: string; count: number }[] = [];
  for (let i = 7; i >= 0; i--) {
    const start = new Date(now);
    start.setDate(now.getDate() - (i * 7));
    const end = new Date(start);
    end.setDate(start.getDate() + 7);
    const count = data.filter((item) => {
      const d = new Date(item.created_at);
      return d >= start && d < end;
    }).length;
    const label = `${start.getMonth() + 1}/${start.getDate()}`;
    weeks.push({ week: label, count });
  }
  return weeks;
}

const BAR_COLORS = [
  'bg-primary-500', 'bg-purple-500', 'bg-blue-500', 'bg-green-500',
  'bg-yellow-500', 'bg-pink-500', 'bg-cyan-500', 'bg-orange-500',
  'bg-red-500', 'bg-indigo-500', 'bg-teal-500', 'bg-rose-500',
];

export default function AnalyticsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState<InterviewHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      setLoading(true);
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
        .catch(() => toast.error('Failed to load analytics'))
        .finally(() => setLoading(false));
    }
  }, [user]);

  const totalInterviews = history.length;

  const scores = history
    .map((h) => extractScore(h.feedback_report))
    .filter((s): s is number => s !== null);
  const avgScore = scores.length > 0 ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : 'N/A';

  const roleCounts = countByField(history, 'role');
  const roundCounts = countByField(history, 'round_type');
  const weeklyData = getWeeklyData(history);

  const maxBarCount = Math.max(...Object.values(roleCounts), ...Object.values(roundCounts), 1);
  const maxWeekCount = Math.max(...weeklyData.map((w) => w.count), 1);

  const recentScores = history
    .slice(0, 10)
    .map((h) => ({
      date: new Date(h.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      score: extractScore(h.feedback_report),
      role: h.role,
    }))
    .filter((d) => d.score !== null)
    .reverse();

  const bestRole = Object.entries(roleCounts).sort((a, b) => b[1] - a[1])[0];
  const bestRound = Object.entries(roundCounts).sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="min-h-screen">
      <header className="glass border-b border-dark-700/50 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/dashboard')} className="p-2 rounded-lg hover:bg-dark-800 text-dark-400 hover:text-white transition-colors">
              <FiArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold text-white">Analytics</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="glass rounded-2xl p-6 h-32 shimmer" />
              ))}
            </div>
          ) : totalInterviews === 0 ? (
            <div className="glass rounded-2xl p-12 text-center">
              <FiBarChart2 className="w-12 h-12 mx-auto mb-3 opacity-30 text-dark-500" />
              <p className="text-dark-400">No interviews yet. Start your first one to see analytics!</p>
            </div>
          ) : (
            <>
              {/* Stat Cards */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {[
                  { icon: FiTarget, label: 'Total Interviews', value: totalInterviews, color: 'from-primary-500 to-purple-500' },
                  { icon: FiAward, label: 'Avg Score', value: `${avgScore}/10`, color: 'from-green-500 to-emerald-500' },
                  { icon: FiBriefcase, label: 'Top Role', value: bestRole?.[0] || 'N/A', color: 'from-blue-500 to-cyan-500' },
                  { icon: FiTrendingUp, label: 'Top Round', value: bestRound?.[0] || 'N/A', color: 'from-yellow-500 to-orange-500' },
                ].map((stat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="glass rounded-2xl p-5"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                        <stat.icon className="w-5 h-5 text-white" />
                      </div>
                      <span className="text-dark-400 text-sm">{stat.label}</span>
                    </div>
                    <p className="text-white text-xl font-bold truncate">{stat.value}</p>
                  </motion.div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-6 mb-8">
                {/* Interviews by Role */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-2xl p-6">
                  <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <FiBriefcase className="w-4 h-4" /> Interviews by Role
                  </h3>
                  <div className="space-y-3">
                    {Object.entries(roleCounts)
                      .sort((a, b) => b[1] - a[1])
                      .map(([role, count], i) => (
                        <div key={role} className="flex items-center gap-3">
                          <span className="text-dark-300 text-sm w-40 truncate">{role}</span>
                          <div className="flex-1 h-6 bg-dark-900/50 rounded-lg overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${(count / maxBarCount) * 100}%` }}
                              transition={{ delay: 0.3 + i * 0.05, duration: 0.5 }}
                              className={`h-full rounded-lg ${BAR_COLORS[i % BAR_COLORS.length]}`}
                            />
                          </div>
                          <span className="text-white text-sm font-semibold w-8 text-right">{count}</span>
                        </div>
                      ))}
                  </div>
                </motion.div>

                {/* Interviews by Round */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass rounded-2xl p-6">
                  <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <FiTarget className="w-4 h-4" /> Interviews by Round
                  </h3>
                  <div className="space-y-3">
                    {Object.entries(roundCounts)
                      .sort((a, b) => b[1] - a[1])
                      .map(([round, count], i) => (
                        <div key={round} className="flex items-center gap-3">
                          <span className="text-dark-300 text-sm w-40 truncate">{round}</span>
                          <div className="flex-1 h-6 bg-dark-900/50 rounded-lg overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${(count / maxBarCount) * 100}%` }}
                              transition={{ delay: 0.4 + i * 0.05, duration: 0.5 }}
                              className={`h-full rounded-lg ${BAR_COLORS[(i + 3) % BAR_COLORS.length]}`}
                            />
                          </div>
                          <span className="text-white text-sm font-semibold w-8 text-right">{count}</span>
                        </div>
                      ))}
                  </div>
                </motion.div>
              </div>

              {/* Weekly Trend */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass rounded-2xl p-6 mb-8">
                <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <FiCalendar className="w-4 h-4" /> Weekly Activity (Last 8 Weeks)
                </h3>
                <div className="flex items-end gap-2 h-48">
                  {weeklyData.map((week, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-dark-400 text-xs font-medium">{week.count}</span>
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: week.count > 0 ? `${(week.count / maxWeekCount) * 100}%` : '4px' }}
                        transition={{ delay: 0.5 + i * 0.05, duration: 0.4 }}
                        className={`w-full rounded-t-lg min-h-[4px] ${
                          week.count > 0 ? 'bg-gradient-to-t from-primary-600 to-primary-400' : 'bg-dark-800'
                        }`}
                      />
                      <span className="text-dark-500 text-xs">{week.week}</span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Score Trend */}
              {recentScores.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass rounded-2xl p-6 mb-8">
                  <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <FiTrendingUp className="w-4 h-4" /> Score Trend (Last 10 Interviews)
                  </h3>
                  <div className="flex items-end gap-3 h-48">
                    {recentScores.map((item, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                        <span className="text-dark-400 text-xs font-medium">{item.score}/10</span>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${(item.score! / 10) * 100}%` }}
                          transition={{ delay: 0.6 + i * 0.05, duration: 0.4 }}
                          className={`w-full rounded-t-lg min-h-[4px] ${
                            item.score! >= 7 ? 'bg-gradient-to-t from-green-600 to-green-400'
                              : item.score! >= 4 ? 'bg-gradient-to-t from-yellow-600 to-yellow-400'
                              : 'bg-gradient-to-t from-red-600 to-red-400'
                          }`}
                        />
                        <span className="text-dark-500 text-xs truncate w-full text-center">{item.date}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-center gap-6 mt-4">
                    <div className="flex items-center gap-1.5 text-xs text-dark-400">
                      <div className="w-3 h-3 rounded bg-green-500" /> Good (7+)
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-dark-400">
                      <div className="w-3 h-3 rounded bg-yellow-500" /> Average (4-6)
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-dark-400">
                      <div className="w-3 h-3 rounded bg-red-500" /> Needs Work (&lt;4)
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Recent Interviews Table */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="glass rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <FiClock className="w-4 h-4" /> Recent Interviews
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-dark-700/50">
                        <th className="text-left text-dark-400 font-medium pb-3 pr-4">Date</th>
                        <th className="text-left text-dark-400 font-medium pb-3 pr-4">Role</th>
                        <th className="text-left text-dark-400 font-medium pb-3 pr-4">Round</th>
                        <th className="text-left text-dark-400 font-medium pb-3">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.slice(0, 10).map((item) => {
                        const score = extractScore(item.feedback_report);
                        return (
                          <tr key={item.id} className="border-b border-dark-700/30">
                            <td className="py-3 pr-4 text-dark-300">
                              {new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </td>
                            <td className="py-3 pr-4 text-white font-medium">{item.role}</td>
                            <td className="py-3 pr-4 text-dark-300">{item.round_type}</td>
                            <td className="py-3">
                              {score !== null ? (
                                <span className={`px-2 py-0.5 rounded-lg text-xs font-semibold ${
                                  score >= 7 ? 'bg-green-500/20 text-green-400'
                                    : score >= 4 ? 'bg-yellow-500/20 text-yellow-400'
                                    : 'bg-red-500/20 text-red-400'
                                }`}>
                                  {score}/10
                                </span>
                              ) : (
                                <span className="text-dark-500">-</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
}
