import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { chatAPI } from '../services/api';
import {
  FiArrowLeft, FiSend, FiUser, FiCpu, FiMessageSquare,
  FiCornerDownLeft, FiCopy, FiCheck, FiZap
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import BrandLogo from '../components/BrandLogo';
import MarkdownText, { stripMarkdown } from '../components/MarkdownText';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const SUGGESTED_PROMPTS = [
  'Can you clarify the time/space complexity tradeoff for the optimal approach?',
  'Give me an architectural follow-up question based on this problem.',
  'How could I restructure my verbal answer to better follow the STAR method?',
  'What are common edge cases candidates miss on this question?',
];

export default function ChatPage() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem('feedbackReport');
    setMessages([
      {
        role: 'assistant',
        content: stored
          ? "Hello! I've loaded your full interview transcript and feedback report. I'm ready to answer any questions about your feedback, help optimize your code solutions, or run follow-up mock scenarios. What would you like to explore?"
          : "Hello! I'm your AI Interview Coach. How can I help you improve your technical or behavioral interview performance today?",
      },
    ]);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (messageText?: string) => {
    const textToSend = (messageText || input).trim();
    if (!textToSend || loading) return;

    const userMsg: Message = { role: 'user', content: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const stored = localStorage.getItem('feedbackReport');
      const systemMsg = stored
        ? {
            role: 'system',
            content: `You are an elite Senior Staff Engineer and AI Interview Coach. Here is the feedback report from the candidate's recent session:\n${stored}\nProvide thoughtful, actionable, production-grade guidance.`,
          }
        : {
            role: 'system',
            content: 'You are an elite Senior Staff Engineer and AI Interview Coach.',
          };

      const allMessages = [
        systemMsg,
        ...messages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: textToSend },
      ];

      const result = await chatAPI.sendMessage({ messages: allMessages as any });
      setMessages((prev) => [...prev, { role: 'assistant', content: result.response }]);
    } catch {
      toast.error('Failed to receive response from coach');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'I encountered a connection error while generating the response. Please try sending your question again.',
        },
      ]);
    }
    setLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopyMessage = async (content: string, index: number) => {
    try {
      await navigator.clipboard.writeText(stripMarkdown(content));
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {}
  };

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Precision Topbar */}
      <header className="nav-blur sticky top-0 z-30 shrink-0">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/feedback')}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors"
              title="Return to Feedback Report"
            >
              <FiArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <FiCpu className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-white">AI Interview Coach Studio</h1>
                <p className="text-xs text-slate-500 font-mono">Senior Staff Rehearsal Guidance</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono bg-slate-900 border border-slate-800 text-slate-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-indicator" />
              SESSION CONTEXT ACTIVE
            </span>
          </div>
        </div>
      </header>

      {/* Messages Thread Container */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';

            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3.5 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                {/* Avatar Icon */}
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border text-xs font-semibold ${
                    isUser
                      ? 'bg-indigo-600 text-slate-950 border-indigo-500 shadow-subtle'
                      : 'bg-slate-900 text-indigo-400 border-slate-800'
                  }`}
                >
                  {isUser ? <FiUser className="w-4 h-4" /> : <FiCpu className="w-4 h-4" />}
                </div>

                {/* Message Bubble Card */}
                <div className={`group relative max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 sm:p-5 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'bg-indigo-600 text-slate-950 shadow-subtle'
                    : 'surface-card border border-slate-800 text-slate-200'
                }`}>
                  {isUser ? (
                    <p className="whitespace-pre-wrap font-sans">{msg.content}</p>
                  ) : (
                    <MarkdownText className="font-sans">{msg.content}</MarkdownText>
                  )}

                  {/* Copy helper */}
                  {!isUser && (
                    <div className="flex items-center justify-end mt-2 pt-2 border-t border-slate-800/80">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.content, idx)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300"
                      >
                        {copiedIndex === idx ? (
                          <>
                            <FiCheck className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <FiCopy className="w-3 h-3" />
                            <span>Copy response</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}

          {/* Assistant Thinking State */}
          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-3.5"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 text-indigo-400 flex items-center justify-center shrink-0">
                <FiCpu className="w-4 h-4" />
              </div>
              <div className="surface-card rounded-2xl px-5 py-4 border border-slate-800 flex items-center gap-2">
                <span className="text-xs text-slate-400 font-mono">Synthesizing coach response</span>
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Suggested Prompts Strip (shows when few messages) */}
      {messages.length <= 3 && (
        <div className="shrink-0 border-t border-slate-800/60 bg-slate-950/70 px-4 py-2.5">
          <div className="max-w-4xl mx-auto flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-mono text-slate-500 flex items-center gap-1 shrink-0">
              <FiZap className="w-3 h-3 text-indigo-400" />
              Suggested:
            </span>
            {SUGGESTED_PROMPTS.map((prompt, pIndex) => (
              <button
                key={pIndex}
                type="button"
                onClick={() => handleSend(prompt)}
                className="shrink-0 text-xs text-slate-300 hover:text-white bg-slate-950 hover:bg-slate-800 border border-slate-800 px-3 py-1 rounded-md transition-colors truncate max-w-xs"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Box Footer */}
      <div className="shrink-0 border-t border-slate-800 nav-blur px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex gap-3 items-end">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a clarifying question, request code improvements, or practice drill-downs..."
              rows={1}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-3 text-white text-xs sm:text-sm resize-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 placeholder-slate-600 max-h-36 leading-relaxed"
              style={{ minHeight: '48px' }}
            />
          </div>

          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
            className="w-12 h-12 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:hover:bg-indigo-600 text-slate-950 flex items-center justify-center transition-all shadow-subtle shrink-0"
            title="Send message (Enter)"
          >
            <FiSend className="w-4 h-4" />
          </button>
        </div>
        <div className="max-w-4xl mx-auto flex items-center justify-between mt-2 text-xs text-slate-500 font-mono">
          <span>Press Enter to send &bull; Shift + Enter for new line</span>
          <span>Calibrated for senior technical depth</span>
        </div>
      </div>
    </div>
  );
}
