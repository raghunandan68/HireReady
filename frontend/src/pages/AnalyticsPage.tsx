import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { historyAPI, InterviewHistory } from '../services/api';
import toast from 'react-hot-toast';
import {
  FiArrowLeft, FiBarChart2, FiTrendingUp, FiTarget,
  FiClock, FiBriefcase, FiAward, FiCalendar, FiSearch
} from 'react-icons/fi';
import BrandLogo from '../components/BrandLogo';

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

export default function AnalyticsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState<InterviewHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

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
        .catch(() => toast.error('Failed to load assessment analytics'))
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
      <header className="nav-blur sticky top-0 z-30 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors"
              title="Return to Dashboard"
            >
              <FiArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <BrandLogo size="sm" />
              <span className="text-slate-600 font-mono text-xs">/</span>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
                Candidate Analytics
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 live-indicator" />
            <span>METRICS RECONCILED</span>
          </div>
        </div>
      </header>

      {/* Main Analytics Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          {/* Header Description */}
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-white font-display">
              Performance Intelligence & Rehearsal Metrics
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Longitudinal tracking across interview specializations, score progression, and practice volume.
            </p>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="surface-card rounded-2xl p-6 h-32 shimmer border border-slate-800" />
              ))}
            </div>
          ) : totalInterviews === 0 ? (
            <div className="surface-card rounded-2xl p-12 text-center border border-slate-800 mb-8">
              <FiBarChart2 className="w-12 h-12 mx-auto mb-3 opacity-40 text-slate-600" />
              <h3 className="text-base font-bold text-white mb-1">No Assessment Data Yet</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mb-5">
                Complete your first mock interview to generate scoring telemetry and competency trends.
              </p>
              <button
                onClick={() => navigate('/dashboard')}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow-subtle transition-all"
              >
                Go to Interview Studio
              </button>
            </div>
          ) : (
            <>
              {/* Primary Metric KPI Cards */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {/* Total Sessions */}
                <div className="surface-card rounded-2xl p-5 border border-slate-800 shadow-elevated">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono uppercase text-slate-400">Total Interviews</span>
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                      <FiTarget className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-white font-mono tabular-nums">{totalInterviews}</p>
                  <p className="text-[11px] text-slate-500 mt-1">Sessions recorded</p>
                </div>

                {/* Average Score */}
                <div className="surface-card rounded-2xl p-5 border border-slate-800 shadow-elevated">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono uppercase text-slate-400">Average Score</span>
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <FiAward className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-white font-mono tabular-nums">
                    {avgScore}{avgScore !== 'N/A' && <span className="text-sm text-slate-500 font-sans">/10</span>}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {avgScore !== 'N/A' && Number(avgScore) >= 7 ? 'Competitive Staff Tier' : 'Continuous Rehearsal'}
                  </p>
                </div>

                {/* Top Job Track */}
                <div className="surface-card rounded-2xl p-5 border border-slate-800 shadow-elevated">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono uppercase text-slate-400">Primary Role</span>
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <FiBriefcase className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-lg font-bold text-white truncate font-sans">{bestRole?.[0] || 'N/A'}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{bestRole?.[1] || 0} sessions completed</p>
                </div>

                {/* Top Round Format */}
                <div className="surface-card rounded-2xl p-5 border border-slate-800 shadow-elevated">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono uppercase text-slate-400">Primary Format</span>
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                      <FiTrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-lg font-bold text-white truncate font-sans">{bestRound?.[0] || 'N/A'}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{bestRound?.[1] || 0} sessions completed</p>
                </div>
              </div>

              {/* Charts Grid: Role & Round Distribution */}
              <div className="grid lg:grid-cols-2 gap-6 mb-8">
                {/* Distribution by Role */}
                <div className="surface-card rounded-2xl p-6 border border-slate-800 shadow-elevated">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold mb-5 flex items-center gap-2">
                    <FiBriefcase className="w-4 h-4 text-indigo-400" />
                    Practice Distribution by Role Track
                  </h3>
                  <div className="space-y-3.5">
                    {Object.entries(roleCounts)
                      .sort((a, b) => b[1] - a[1])
                      .map(([roleName, count], idx) => {
                        const pct = Math.round((count / maxBarCount) * 100);
                        return (
                          <div key={roleName} className="space-y-1 text-xs">
                            <div className="flex justify-between items-center text-slate-300">
                              <span className="font-medium truncate max-w-xs">{roleName}</span>
                              <span className="font-mono text-slate-400 text-[11px]">
                                {count} {count === 1 ? 'session' : 'sessions'}
                              </span>
                            </div>
                            <div className="h-2 bg-[#070b14] rounded-full overflow-hidden border border-slate-800/80">
                              <div
                                style={{ width: `${pct}%` }}
                                className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                              />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Distribution by Round */}
                <div className="surface-card rounded-2xl p-6 border border-slate-800 shadow-elevated">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold mb-5 flex items-center gap-2">
                    <FiTarget className="w-4 h-4 text-indigo-400" />
                    Practice Distribution by Round Format
                  </h3>
                  <div className="space-y-3.5">
                    {Object.entries(roundCounts)
                      .sort((a, b) => b[1] - a[1])
                      .map(([roundName, count], idx) => {
                        const pct = Math.round((count / maxBarCount) * 100);
                        return (
                          <div key={roundName} className="space-y-1 text-xs">
                            <div className="flex justify-between items-center text-slate-300">
                              <span className="font-medium truncate max-w-xs">{roundName}</span>
                              <span className="font-mono text-slate-400 text-[11px]">
                                {count} {count === 1 ? 'session' : 'sessions'}
                              </span>
                            </div>
                            <div className="h-2 bg-[#070b14] rounded-full overflow-hidden border border-slate-800/80">
                              <div
                                style={{ width: `${pct}%` }}
                                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                              />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>

              {/* Weekly Practice Activity Cadence */}
              <div className="surface-card rounded-2xl p-6 border border-slate-800 shadow-elevated mb-8">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-6">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold flex items-center gap-2">
                    <FiCalendar className="w-4 h-4 text-indigo-400" />
                    Weekly Assessment Cadence (Last 8 Weeks)
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">
                    Sessions per 7-day interval
                  </span>
                </div>

                <div className="flex items-end gap-3 sm:gap-6 h-44 pt-4">
                  {weeklyData.map((week, idx) => {
                    const heightPct = week.count > 0 ? Math.max((week.count / maxWeekCount) * 100, 8) : 4;
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                        <span className="text-[11px] font-mono text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                          {week.count}
                        </span>
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={`w-full rounded-md transition-all duration-300 ${
                            week.count > 0
                              ? 'bg-indigo-600 group-hover:bg-indigo-500 shadow-subtle'
                              : 'bg-slate-900 border border-slate-800'
                          }`}
                        />
                        <span className="text-[11px] font-mono text-slate-500 truncate w-full text-center">
                          {week.week}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Longitudinal Score Trend */}
              {recentScores.length > 0 && (
                <div className="surface-card rounded-2xl p-6 border border-slate-800 shadow-elevated mb-8">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-6">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold flex items-center gap-2">
                      <FiTrendingUp className="w-4 h-4 text-indigo-400" />
                      Score Progression (Last 10 Evaluated Sessions)
                    </h3>
                    <div className="flex items-center gap-4 text-[11px] font-mono">
                      <span className="flex items-center gap-1.5 text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" /> &ge; 7 (Senior / Staff)
                      </span>
                      <span className="flex items-center gap-1.5 text-amber-400">
                        <span className="w-2 h-2 rounded-full bg-amber-400" /> 4 - 6.9 (Solid)
                      </span>
                      <span className="flex items-center gap-1.5 text-rose-400">
                        <span className="w-2 h-2 rounded-full bg-rose-400" /> &lt; 4 (Needs Focus)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-end gap-3 sm:gap-6 h-44 pt-4">
                    {recentScores.map((item, idx) => {
                      const scoreHeight = Math.max((item.score! / 10) * 100, 6);
                      const isHigh = item.score! >= 7;
                      const isMid = item.score! >= 4 && item.score! < 7;

                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                          <span className="text-[11px] font-mono text-slate-300 font-bold">
                            {item.score}/10
                          </span>
                          <div
                            style={{ height: `${scoreHeight}%` }}
                            className={`w-full rounded-md transition-all duration-300 ${
                              isHigh
                                ? 'bg-emerald-500 group-hover:bg-emerald-400'
                                : isMid
                                ? 'bg-amber-500 group-hover:bg-amber-400'
                                : 'bg-rose-500 group-hover:bg-rose-400'
                            }`}
                          />
                          <span className="text-[10px] font-mono text-slate-500 truncate w-full text-center">
                            {item.date}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Assessment Audit Log Table */}
              <div className="surface-card rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-elevated">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80 mb-5">
                  <h3 className="text-sm font-bold text-white font-display">
                    Assessment Audit Log
                  </h3>

                  <div className="relative w-full sm:w-64">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Filter records..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 bg-[#090d16] border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-600 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-500 font-mono text-[11px] uppercase tracking-wider">
                        <th className="text-left pb-3 pr-4 font-semibold">Assessment Date</th>
                        <th className="text-left pb-3 pr-4 font-semibold">Job Track</th>
                        <th className="text-left pb-3 pr-4 font-semibold">Format</th>
                        <th className="text-left pb-3 font-semibold">Evaluated Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredHistory.slice(0, 15).map((item) => {
                        const score = extractScore(item.feedback_report);
                        return (
                          <tr key={item.id} className="hover:bg-slate-900/40 transition-colors">
                            <td className="py-3.5 pr-4 text-slate-400 font-mono text-[11px]">
                              {new Date(item.created_at).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="py-3.5 pr-4 text-white font-medium">{item.role}</td>
                            <td className="py-3.5 pr-4 text-slate-400 font-mono text-[11px]">
                              {item.round_type}
                            </td>
                            <td className="py-3.5">
                              {score !== null ? (
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${
                                    score >= 7
                                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                      : score >= 4
                                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                                      : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                                  }`}
                                >
                                  {score}/10
                                </span>
                              ) : (
                                <span className="text-slate-600 font-mono text-[11px]">&mdash;</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
}
