import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useInterview } from '../context/InterviewContext';
import { useAuth } from '../context/AuthContext';
import { interviewAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  FiArrowLeft, FiMessageCircle, FiCheckCircle, FiAlertTriangle,
  FiTarget, FiSun, FiBarChart2, FiBookOpen, FiZap, FiAward,
  FiCheck, FiTerminal, FiLayers
} from 'react-icons/fi';
import BrandLogo from '../components/BrandLogo';

export default function FeedbackPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { config, transcript, resetInterview } = useInterview();
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const feedbackCalledRef = useRef(false);

  useEffect(() => {
    if (transcript.length === 0) {
      navigate('/dashboard');
      return;
    }
    if (!feedbackCalledRef.current) {
      feedbackCalledRef.current = true;
      generateFeedback();
    }
  }, []);

  const generateFeedback = async () => {
    setLoading(true);
    try {
      const result = await interviewAPI.generateFeedback({
        transcript,
        round: config?.roundType || 'General',
        role: config?.role || 'Unknown',
        user_id: user?.id || '',
      });
      setFeedback(result.feedback);
      localStorage.setItem('feedbackReport', result.feedback);
    } catch {
      setError('Failed to generate assessment report. You can retry below.');
      toast.error('Failed to generate evaluation feedback');
    }
    setLoading(false);
  };

  const handleBack = () => {
    resetInterview();
    navigate('/dashboard');
  };

  const handleChat = () => {
    navigate('/chat');
  };

  // Parse feedback sections for display
  const renderFeedbackSections = () => {
    if (!feedback) return null;
    const sections = feedback.split(/###\s+/).filter(Boolean);

    return sections.map((section, i) => {
      const lines = section.trim().split('\n');
      const title = lines[0].trim();
      const content = lines.slice(1).join('\n').trim();

      const getSectionMetadata = () => {
        if (title.toLowerCase().includes('score')) {
          return {
            icon: FiAward,
            badge: 'Quantitative Rubric',
            color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
          };
        }
        if (title.toLowerCase().includes('ideal')) {
          return {
            icon: FiTarget,
            badge: 'Reference Solution',
            color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
          };
        }
        if (title.toLowerCase().includes('analysis') || title.toLowerCase().includes('strength')) {
          return {
            icon: FiBookOpen,
            badge: 'Technical Analysis',
            color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
          };
        }
        if (title.toLowerCase().includes('gap') || title.toLowerCase().includes('weakness')) {
          return {
            icon: FiAlertTriangle,
            badge: 'Critical Areas for Growth',
            color: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
          };
        }
        if (title.toLowerCase().includes('suggestion') || title.toLowerCase().includes('recommendation')) {
          return {
            icon: FiSun,
            badge: 'Study Roadmap',
            color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
          };
        }
        return {
          icon: FiCheckCircle,
          badge: 'Evaluation Vector',
          color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
        };
      };

      const meta = getSectionMetadata();
      const Icon = meta.icon;

      return (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08 }}
          className="surface-card rounded-2xl p-6 border border-slate-800 shadow-elevated"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${meta.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="text-base font-semibold text-white font-sans">{title}</h3>
            </div>
            <span className="text-[11px] font-mono uppercase text-slate-500 tracking-wider">
              {meta.badge}
            </span>
          </div>

          <div className="text-slate-300 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-sans">
            {content}
          </div>
        </motion.div>
      );
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070b14] text-slate-100">
      {/* Top Header */}
      <header className="nav-blur sticky top-0 z-30 shrink-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors"
              title="Return to Dashboard"
            >
              <FiArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <BrandLogo size="sm" />
              <span className="text-slate-600 font-mono text-xs">/</span>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
                Evaluation Report
              </span>
            </div>
          </div>

          <button
            onClick={handleChat}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-subtle transition-all"
          >
            <FiMessageCircle className="w-3.5 h-3.5" />
            <span>Chat with AI Coach</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
        {/* Executive Summary Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface-card rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-elevated"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800/80 mb-6">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-indigo-400 font-semibold">
                Assessment Completed
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1 font-display">
                Staff Candidate Performance Report
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                detailed feedback generated from your interview performance
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-semibold">
                <FiCheckCircle className="w-4 h-4" />
                VERIFIED SUBMISSION
              </span>
            </div>
          </div>

          {/* Quick Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-xl bg-[#070b14] border border-slate-800">
              <span className="text-[11px] font-mono uppercase text-slate-500 block mb-1">
                Target Role
              </span>
              <p className="text-sm font-semibold text-white truncate">
                {config?.role || 'General'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#070b14] border border-slate-800">
              <span className="text-[11px] font-mono uppercase text-slate-500 block mb-1">
                Round Format
              </span>
              <p className="text-sm font-semibold text-white truncate">
                {config?.roundType || 'Technical'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#070b14] border border-slate-800">
              <span className="text-[11px] font-mono uppercase text-slate-500 block mb-1">
                Domain Category
              </span>
              <p className="text-sm font-semibold text-white truncate">
                {config?.category || 'Algorithms'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#070b14] border border-slate-800">
              <span className="text-[11px] font-mono uppercase text-slate-500 block mb-1">
                Questions Assessed
              </span>
              <p className="text-sm font-semibold text-indigo-400 font-mono">
                {transcript.length} {transcript.length === 1 ? 'Problem' : 'Problems'}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Loading State */}
        {loading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="surface-card rounded-2xl p-6 border border-slate-800">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-lg shimmer" />
                  <div className="h-4 bg-slate-800 rounded w-48 shimmer" />
                </div>
                <div className="space-y-2">
                  <div className="h-3 bg-slate-800 rounded w-full shimmer" />
                  <div className="h-3 bg-slate-800 rounded w-5/6 shimmer" />
                  <div className="h-3 bg-slate-800 rounded w-3/4 shimmer" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="surface-card rounded-2xl p-8 text-center border border-slate-800">
            <FiAlertTriangle className="w-10 h-10 text-rose-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white mb-1">Evaluation Generation Issue</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mb-5 leading-relaxed">{error}</p>
            <button
              onClick={() => {
                setError('');
                generateFeedback();
              }}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow-subtle transition-all"
            >
              Retry Evaluation Request
            </button>
          </div>
        )}

        {/* Feedback Section Cards */}
        {!loading && feedback && (
          <div className="space-y-5">
            {renderFeedbackSections()}
          </div>
        )}

        {/* Full Session Transcript */}
        {!loading && transcript.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="surface-card rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-elevated"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-6">
              <div className="flex items-center gap-2">
                <FiTerminal className="w-4 h-4 text-indigo-400" />
                <h3 className="text-base font-bold text-white font-sans">Complete Session Transcript</h3>
              </div>
              <span className="text-xs font-mono text-slate-500">
                {transcript.length} {transcript.length === 1 ? 'Prompt' : 'Prompts'} Logged
              </span>
            </div>

            <div className="space-y-5">
              {transcript.map((entry, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-[#070b14] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800/80">
                    <span className="font-mono font-bold text-indigo-400">
                      QUESTION {idx + 1}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 font-medium leading-relaxed">
                    {entry.question}
                  </p>
                  <div>
                    <span className="text-[11px] font-mono uppercase text-slate-500 block mb-1.5">
                      Candidate Answer:
                    </span>
                    <pre className="bg-[#05080f] p-3.5 rounded-lg border border-slate-800/80 text-slate-300 font-mono text-xs leading-5 overflow-x-auto whitespace-pre-wrap">
                      {entry.answer}
                    </pre>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Bottom Actions */}
        <div className="flex flex-col sm:flex-row gap-4 pt-4 pb-8">
          <button
            onClick={handleBack}
            className="flex-1 py-3 px-4 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <FiArrowLeft className="w-4 h-4" />
            <span>Return to Studio Dashboard</span>
          </button>

          <button
            onClick={handleChat}
            className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-subtle hover:shadow transition-all"
          >
            <FiMessageCircle className="w-4 h-4" />
            <span>Debrief with AI Interview Coach</span>
          </button>
        </div>
      </main>
    </div>
  );
}
