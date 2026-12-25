import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface InterviewConfig {
  role: string;
  roundType: string;
  difficulty: string;
  category: string;
  timerSeconds: number | null;
}

export interface TranscriptEntry {
  question: string;
  answer: string;
}

interface InterviewContextType {
  config: InterviewConfig | null;
  setConfig: (config: InterviewConfig) => void;
  transcript: TranscriptEntry[];
  addToTranscript: (entry: TranscriptEntry) => void;
  clearTranscript: () => void;
  currentQuestion: string;
  setCurrentQuestion: (q: string) => void;
  codeAnswer: string;
  setCodeAnswer: (code: string) => void;
  codeOutput: any;
  setCodeOutput: (output: any) => void;
  answerText: string;
  setAnswerText: (text: string) => void;
  startTime: number | null;
  setStartTime: (t: number) => void;
  escCount: number;
  incrementEscCount: () => void;
  resetInterview: () => void;
}

const InterviewContext = createContext<InterviewContextType | undefined>(undefined);

export function InterviewProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<InterviewConfig | null>(() => {
    const stored = localStorage.getItem('interviewConfig');
    return stored ? JSON.parse(stored) : null;
  });
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [codeAnswer, setCodeAnswer] = useState('# Write your code here\n');
  const [codeOutput, setCodeOutput] = useState<any>(null);
  const [answerText, setAnswerText] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [escCount, setEscCount] = useState(0);

  const handleSetConfig = (c: InterviewConfig) => {
    setConfig(c);
    localStorage.setItem('interviewConfig', JSON.stringify(c));
  };

  const addToTranscript = (entry: TranscriptEntry) => {
    setTranscript((prev) => [...prev, entry]);
  };

  const clearTranscript = () => setTranscript([]);

  const incrementEscCount = () => setEscCount((prev) => prev + 1);

  const resetInterview = () => {
    setTranscript([]);
    setCurrentQuestion('');
    setCodeAnswer('# Write your code here\n');
    setCodeOutput(null);
    setAnswerText('');
    setStartTime(null);
    setEscCount(0);
    localStorage.removeItem('interviewConfig');
    localStorage.removeItem('interviewState');
  };

  return (
    <InterviewContext.Provider
      value={{
        config,
        setConfig: handleSetConfig,
        transcript,
        addToTranscript,
        clearTranscript,
        currentQuestion,
        setCurrentQuestion,
        codeAnswer,
        setCodeAnswer,
        codeOutput,
        setCodeOutput,
        answerText,
        setAnswerText,
        startTime,
        setStartTime,
        escCount,
        incrementEscCount,
        resetInterview,
      }}
    >
      {children}
    </InterviewContext.Provider>
  );
}

export function useInterview() {
  const context = useContext(InterviewContext);
  if (!context) throw new Error('useInterview must be used within InterviewProvider');
  return context;
}
