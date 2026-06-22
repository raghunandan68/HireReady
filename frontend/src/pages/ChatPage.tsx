import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { chatAPI } from '../services/api';
import { FiArrowLeft, FiSend, FiUser, FiCpu } from 'react-icons/fi';
import toast from 'react-hot-toast';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatPage() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Initialize with welcome message
    const stored = localStorage.getItem('feedbackReport');
    let context = 'You are an AI Interview Coach.';
    if (stored) {
      context += ` Here is the feedback you just gave the user:\n${stored}\nHelp them understand it or practice more.`;
    }
    setMessages([{
      role: 'assistant',
      content: "Hello! I'm your AI Coach. How can I help you improve today? Feel free to ask me to clarify any feedback or if you'd like another practice question."
    }]);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = { role: 'user', content: trimmed };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const stored = localStorage.getItem('feedbackReport');
      const systemMsg = stored
        ? { role: 'system', content: `You are an AI Interview Coach. Here is the feedback you gave the user:\n${stored}` }
        : { role: 'system', content: 'You are an AI Interview Coach.' };

      const allMessages = [systemMsg, ...messages.map(m => ({ role: m.role, content: m.content })), { role: 'user', content: trimmed }];
      const result = await chatAPI.sendMessage({ messages: allMessages as any });
      setMessages(prev => [...prev, { role: 'assistant', content: result.response }]);
    } catch {
      toast.error('Failed to get response');
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
    }
    setLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="glass border-b border-dark-700/50 shrink-0">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <button onClick={() => navigate('/feedback')} className="p-2 rounded-lg hover:bg-dark-800 text-dark-400 hover:text-white transition-colors">
            <FiArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center">
              <FiCpu className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-white">AI Interview Coach</h1>
              <p className="text-xs text-dark-400">Ask anything about your interview</p>
            </div>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                msg.role === 'user' ? 'bg-primary-600/20' : 'bg-gradient-to-br from-primary-500 to-purple-600'
              }`}>
                {msg.role === 'user'
                  ? <FiUser className="w-4 h-4 text-primary-400" />
                  : <FiCpu className="w-4 h-4 text-white" />
                }
              </div>
              <div className={`max-w-[80%] rounded-2xl px-5 py-3 ${
                msg.role === 'user'
                  ? 'bg-primary-600/20 border border-primary-500/20 text-dark-100'
                  : 'glass text-dark-200'
              }`}>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              </div>
            </motion.div>
          ))}

          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center shrink-0">
                <FiCpu className="w-4 h-4 text-white" />
              </div>
              <div className="glass rounded-2xl px-5 py-3">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-dark-700/50 glass px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex gap-3">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question..."
            rows={1}
            className="flex-1 bg-dark-900/50 border border-dark-700 rounded-xl px-4 py-3 text-white text-sm resize-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 placeholder-dark-500 max-h-32"
            style={{ minHeight: '44px' }}
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="w-11 h-11 rounded-xl bg-gradient-to-r from-primary-600 to-purple-600 flex items-center justify-center text-white disabled:opacity-30 transition-opacity shrink-0"
          >
            <FiSend className="w-4 h-4" />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
