import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useInterview } from '../context/InterviewContext';
import { useAuth } from '../context/AuthContext';
import { interviewAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  FiArrowLeft, FiMessageCircle, FiCheckCircle, FiAlertTriangle,
  FiTarget, FiSun, FiBarChart2, FiBookOpen, FiZap
} from 'react-icons/fi';

export default function FeedbackPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { config, transcript, resetInterview } = useInterview();
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const feedbackCalledRef = React.useRef(false);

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
      setError('Failed to generate feedback');
      toast.error('Failed to generate feedback');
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
  const renderFeedback = () => {
    if (!feedback) return null;
    const sections = feedback.split(/###\s+/).filter(Boolean);

    return sections.map((section, i) => {
      const lines = section.trim().split('\n');
      const title = lines[0].trim();
      const content = lines.slice(1).join('\n').trim();

      const getIcon = () => {
        if (title.includes('Score')) return <FiBarChart2 className="w-5 h-5" />;
        if (title.includes('Ideal')) return <FiTarget className="w-5 h-5" />;
        if (title.includes('Analysis')) return <FiBookOpen className="w-5 h-5" />;
        if (title.includes('Gap')) return <FiAlertTriangle className="w-5 h-5" />;
        if (title.includes('Suggestion')) return <FiSun className="w-5 h-5" />;
        return <FiCheckCircle className="w-5 h-5" />;
      };

      const getGradient = () => {
        if (title.includes('Score')) return 'from-blue-500/20 to-cyan-500/20';
        if (title.includes('Ideal')) return 'from-green-500/20 to-emerald-500/20';
        if (title.includes('Analysis')) return 'from-purple-500/20 to-pink-500/20';
        if (title.includes('Gap')) return 'from-orange-500/20 to-red-500/20';
        if (title.includes('Suggestion')) return 'from-yellow-500/20 to-amber-500/20';
        return 'from-primary-500/20 to-purple-500/20';
      };

      return (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
          className="glass rounded-2xl p-6 mb-4"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getGradient()} flex items-center justify-center text-white`}>
              {getIcon()}
            </div>
            <h3 className="text-lg font-semibold text-white">{title}</h3>
          </div>
          <div className="text-dark-200 text-sm leading-relaxed whitespace-pre-wrap pl-13">
            {content}
          </div>
        </motion.div>
      );
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="glass border-b border-dark-700/50 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={handleBack} className="p-2 rounded-lg hover:bg-dark-800 text-dark-400 hover:text-white transition-colors">
              <FiArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold text-white">Interview Feedback</h1>
          </div>
          <div className="flex items-center gap-2 text-dark-400 text-sm">
            <FiCheckCircle className="w-4 h-4 text-green-400" />
            Interview Complete
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-8">
        {/* Summary Bar */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 mb-8">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center">
                <FiZap className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-dark-400 text-xs">Role</p>
                <p className="text-white font-semibold">{config?.role || 'Unknown'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
                <FiTarget className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-dark-400 text-xs">Round</p>
                <p className="text-white font-semibold">{config?.roundType || 'General'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                <FiCheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-dark-400 text-xs">Questions</p>
                <p className="text-white font-semibold">{transcript.length}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Loading */}
        {loading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl shimmer" />
                  <div className="h-5 bg-dark-800 rounded w-48 shimmer" />
                </div>
                <div className="space-y-2">
                  <div className="h-3 bg-dark-800 rounded w-full shimmer" />
                  <div className="h-3 bg-dark-800 rounded w-3/4 shimmer" />
                  <div className="h-3 bg-dark-800 rounded w-5/6 shimmer" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="glass rounded-2xl p-8 text-center">
            <FiAlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-white font-semibold mb-2">Failed to Generate Feedback</p>
            <p className="text-dark-400 text-sm mb-4">{error}</p>
            <button onClick={() => { setError(''); setLoading(true); generateFeedback(); }} className="px-6 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium transition-colors">
              Retry
            </button>
          </div>
        )}

        {/* Feedback Content */}
        {!loading && feedback && renderFeedback()}

        {/* Transcript */}
        {!loading && transcript.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="glass rounded-2xl p-6 mt-8">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <FiBookOpen className="w-5 h-5 text-primary-400" /> Full Transcript
            </h3>
            <div className="space-y-4">
              {transcript.map((entry, i) => (
                <div key={i} className="bg-dark-900/30 rounded-xl p-4 border border-dark-700/30">
                  <p className="text-primary-400 text-xs font-semibold mb-2">Question {i + 1}</p>
                  <p className="text-white text-sm mb-3">{entry.question}</p>
                  <p className="text-dark-400 text-xs font-semibold mb-1">Your Answer:</p>
                  <pre className="text-dark-200 text-sm font-mono whitespace-pre-wrap">{entry.answer}</pre>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Actions */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="flex flex-col sm:flex-row gap-4 mt-8">
          <button
            onClick={handleBack}
            className="flex-1 py-3 border border-dark-600 hover:border-dark-500 text-dark-300 hover:text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-all"
          >
            <FiArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
          <button
            onClick={handleChat}
            className="flex-1 py-3 bg-gradient-to-r from-primary-600 to-purple-600 hover:from-primary-500 hover:to-purple-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg"
          >
            <FiMessageCircle className="w-4 h-4" /> Chat with AI Coach
          </button>
        </motion.div>
      </main>
    </div>
  );
}
