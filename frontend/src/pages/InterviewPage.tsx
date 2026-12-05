import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useInterview } from '../context/InterviewContext';
import { useAuth } from '../context/AuthContext';
import { interviewAPI } from '../services/api';
import {
  initializeFaceDetector, detectFaces, drawDetections, disposeFaceDetector
} from '../services/faceDetection';
import toast from 'react-hot-toast';
import {
  FiSend, FiSquare, FiCode, FiPlay, FiAlertTriangle,
  FiClock, FiMic, FiMicOff, FiMaximize2, FiMinimize2, FiMonitor,
  FiRefreshCw, FiShield, FiCheckCircle, FiChevronDown, FiChevronUp,
  FiFileText, FiTerminal, FiLayers
} from 'react-icons/fi';
import CodeEditor, { DEFAULT_TEMPLATES } from '../components/CodeEditor';
import BrandLogo from '../components/BrandLogo';

const LANGUAGES = [
  { label: 'Python', value: 'python' },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'TypeScript', value: 'typescript' },
  { label: 'SQL', value: 'sql' },
  { label: 'Java', value: 'java' },
  { label: 'C', value: 'c' },
  { label: 'C++', value: 'c++' },
  { label: 'C#', value: 'c#' },
  { label: 'Go', value: 'go' },
  { label: 'Rust', value: 'rust' },
];

const DETECTION_THROTTLE_MS = 300;

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

export default function InterviewPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    config, transcript, addToTranscript, currentQuestion, setCurrentQuestion,
    codeAnswer, setCodeAnswer, codeOutput, setCodeOutput, answerText, setAnswerText,
    startTime, setStartTime, incrementEscCount, resetInterview,
  } = useInterview();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number>(0);
  const terminatedRef = useRef(false);
  const lastDetectionRef = useRef(0);
  const noFaceSinceRef = useRef<number | null>(null);
  const multipleFaceSinceRef = useRef<number | null>(null);
  const multipleFaceWarningCountRef = useRef(0);
  const noFaceWarningCountRef = useRef(0);
  const recognitionRef = useRef<any>(null);

  const [faceCount, setFaceCount] = useState(0);
  const [detectorReady, setDetectorReady] = useState(false);
  const [terminated, setTerminated] = useState(false);
  const [terminationReason, setTerminationReason] = useState('');
  const [isTimeout, setIsTimeout] = useState(false);
  const [multipleFaceWarningCount, setMultipleFaceWarningCount] = useState(0);
  const [noFaceWarningCount, setNoFaceWarningCount] = useState(0);

  const [remaining, setRemaining] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [loading, setLoading] = useState(false);
  const [runningCode, setRunningCode] = useState(false);
  const [language, setLanguage] = useState('python');
  const [codeFiles, setCodeFiles] = useState<Record<string, string>>({});
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage);
    setCodeAnswer(DEFAULT_TEMPLATES[newLanguage] || DEFAULT_TEMPLATES.python);
  };

  const [isFullscreen, setIsFullscreen] = useState(() => !!document.fullscreenElement);
  const [questionNumber, setQuestionNumber] = useState(1);

  const [isRecording, setIsRecording] = useState(false);
  const [transcriptText, setTranscriptText] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);

  const isTechnical = config?.roundType?.includes('Technical') || config?.roundType?.includes('Coding');

  const terminateInterview = useCallback((reason: string, timeout = false) => {
    if (terminatedRef.current) return;
    terminatedRef.current = true;
    setTerminated(true);
    setTerminationReason(reason);
    setIsTimeout(timeout);
    if (timeout) {
      toast('Session time completed. Auto-submitting evaluation...', { icon: '⏱️', duration: 3000 });
    } else {
      toast.error('Session terminated: ' + reason);
    }
    setTimeout(() => {
      addToTranscript({
        question: currentQuestion || 'N/A',
        answer: isTechnical ? codeAnswer : answerText || 'No answer provided.',
      });
      navigate('/feedback');
    }, 2000);
  }, [addToTranscript, currentQuestion, navigate, isTechnical, codeAnswer, answerText]);

  useEffect(() => {
    initializeFaceDetector().then(() => setDetectorReady(true)).catch(console.error);
    return () => { disposeFaceDetector(); };
  }, []);

  useEffect(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const startCam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        // Camera access limited
      }
    };
    startCam();
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (!detectorReady || !videoRef.current || terminatedRef.current) return;
    let running = true;

    const detect = (timestamp: number) => {
      if (!running || terminatedRef.current) return;
      if (!videoRef.current || videoRef.current.readyState < 2) {
        animFrameRef.current = requestAnimationFrame(detect);
        return;
      }

      const timeSinceLastDetection = timestamp - lastDetectionRef.current;
      if (timeSinceLastDetection < DETECTION_THROTTLE_MS) {
        animFrameRef.current = requestAnimationFrame(detect);
        return;
      }
      lastDetectionRef.current = timestamp;

      detectFaces(videoRef.current, timestamp).then((result) => {
        setFaceCount(result.count);

        if (canvasRef.current && videoRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
            drawDetections(
              ctx, result.detections,
              videoRef.current.videoWidth, videoRef.current.videoHeight,
              canvasRef.current.width, canvasRef.current.height
            );
          }
        }

        const now = Date.now();

        if (result.count > 1 && !terminatedRef.current) {
          if (multipleFaceSinceRef.current === null) {
            multipleFaceSinceRef.current = now;
          } else if (now - multipleFaceSinceRef.current >= 5000) {
            multipleFaceWarningCountRef.current++;
            setMultipleFaceWarningCount(multipleFaceWarningCountRef.current);
            multipleFaceSinceRef.current = now;
            if (multipleFaceWarningCountRef.current >= 2) {
              terminateInterview(`Multiple people detected (${result.count} faces). Terminated after 2 warnings.`);
            } else {
              toast(`Warning: Multiple faces detected (${result.count} faces). 1 warning remaining.`, { icon: '⚠️', duration: 5000 });
            }
          }
        } else {
          multipleFaceSinceRef.current = null;
          if (result.count === 1) {
            multipleFaceWarningCountRef.current = 0;
            setMultipleFaceWarningCount(0);
          }
        }

        if (result.count === 0 && !terminatedRef.current) {
          if (noFaceSinceRef.current === null) {
            noFaceSinceRef.current = now;
          } else if (now - noFaceSinceRef.current >= 10000) {
            noFaceWarningCountRef.current++;
            setNoFaceWarningCount(noFaceWarningCountRef.current);
            noFaceSinceRef.current = now;
            if (noFaceWarningCountRef.current >= 2) {
              terminateInterview('No face detected in camera feed. Terminated after 2 warnings.');
            } else {
              toast('Warning: No face detected. 1 warning remaining before termination.', { icon: '⚠️', duration: 5000 });
            }
          }
        } else {
          noFaceSinceRef.current = null;
          if (result.count >= 1) {
            noFaceWarningCountRef.current = 0;
            setNoFaceWarningCount(0);
          }
        }

        if (running) animFrameRef.current = requestAnimationFrame(detect);
      });
    };

    animFrameRef.current = requestAnimationFrame(detect);
    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [detectorReady, terminateInterview]);

  useEffect(() => {
    if (!config?.timerSeconds || startTime === null) return;
    const update = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      const rem = Math.max(0, config.timerSeconds! - elapsed);
      setRemaining(Math.floor(rem));
      if (rem <= 0) {
        terminateInterview('Time completed. Interview auto-submitted.', true);
      }
    };
    update();
    timerRef.current = setInterval(update, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [startTime, config, terminateInterview]);

  useEffect(() => {
    if (startTime === null) setStartTime(Date.now());
  }, [startTime, setStartTime]);

  const localEscCountRef = useRef(0);
  const localFullscreenCountRef = useRef(0);
  const localTabSwitchWarningCountRef = useRef(0);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && !terminatedRef.current) {
        if (localTabSwitchWarningCountRef.current === 0) {
          localTabSwitchWarningCountRef.current++;
          toast('Warning: Tab switching detected. Stay focused.', { icon: '⚠️', duration: 5000 });
        } else {
          terminateInterview('Tab switching detected. Integrity violation.');
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !terminatedRef.current) {
        e.preventDefault();
        localEscCountRef.current++;
        incrementEscCount();
        if (localEscCountRef.current >= 2) {
          terminateInterview('Escape key pressed twice. Integrity violation.');
        } else {
          toast(`Warning: Escape key pressed (${localEscCountRef.current}/2). Next press terminates session.`, { icon: '⚠️' });
        }
      }
    };

    const handleFullscreen = () => {
      if (!document.fullscreenElement && !terminatedRef.current) {
        localFullscreenCountRef.current++;
        if (localFullscreenCountRef.current >= 2) {
          terminateInterview('Exited fullscreen twice. Integrity violation.');
        } else {
          toast('Warning: Stay in fullscreen mode (1/2 exits). Next exit terminates session.', { icon: '⚠️' });
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreen);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreen);
    };
  }, [terminateInterview, incrementEscCount]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }
    const isSecure = window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (!isSecure) {
      setSpeechSupported(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
    };
  }, []);

  useEffect(() => {
    if (!currentQuestion && config && !terminatedRef.current) {
      generateQuestion();
    }
  }, [config]);

  const generateQuestion = async () => {
    if (!config) return;
    setLoading(true);
    try {
      const result = await interviewAPI.generateQuestion({
        role: config.role,
        round_type: config.roundType,
        difficulty: config.difficulty,
        category: config.category,
      });
      setCurrentQuestion(result.question);
      if (isTechnical) {
        setCodeAnswer(DEFAULT_TEMPLATES[language] || DEFAULT_TEMPLATES.python);
        setCodeOutput(null);
      } else {
        setAnswerText('');
      }
      setTranscriptText('');
    } catch {
      toast.error('Failed to generate next question');
    }
    setLoading(false);
  };

  const handleNextQuestion = () => {
    addToTranscript({
      question: currentQuestion,
      answer: isTechnical ? codeAnswer : answerText || 'No answer provided.',
    });
    setCurrentQuestion('');
    setTranscriptText('');
    setQuestionNumber((n) => n + 1);
    generateQuestion();
  };

  const handleEndInterview = () => {
    if (terminatedRef.current) return;
    terminatedRef.current = true;
    addToTranscript({
      question: currentQuestion,
      answer: isTechnical ? codeAnswer : answerText || 'No answer provided.',
    });
    navigate('/feedback');
  };

  const handleRunCode = async () => {
    const stripped = codeAnswer.trim();
    const defaultCode = (DEFAULT_TEMPLATES[language] || DEFAULT_TEMPLATES.python).trim();
    if (!stripped || stripped === defaultCode) {
      toast.error('Write code before executing');
      return;
    }
    setRunningCode(true);
    try {
      const result: any = await interviewAPI.executeCode({ language, code: codeAnswer });
      if (result && result.error) {
        setCodeOutput({ error: result.error, code: result.code !== undefined ? result.code : -1 });
      } else if (result && (result.stdout !== undefined || result.stderr !== undefined || result.code !== undefined)) {
        setCodeOutput({
          stdout: result.stdout || '',
          stderr: result.stderr || '',
          code: result.code !== undefined ? result.code : 0,
        });
      } else if (result && result.code === 0) {
        setCodeOutput({ stdout: '', stderr: '', code: 0 });
      } else {
        setCodeOutput({ error: 'Unknown execution error', code: -1 });
      }
    } catch (e: any) {
      setCodeOutput({ error: e?.message || 'Code execution failed', code: -1 });
    } finally {
      setRunningCode(false);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
        recognitionRef.current = null;
      }
      setIsRecording(false);
      toast('Speech recording paused', { icon: '🎤' });
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Speech recognition not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    let finalTranscript = answerText || '';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript + ' ';
          setAnswerText(finalTranscript.trim());
          setTranscriptText(finalTranscript.trim());
        } else {
          interimTranscript += result[0].transcript;
          setTranscriptText((finalTranscript + interimTranscript).trim());
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === 'no-speech') {
        toast('No speech detected. Please speak into microphone.', { icon: '🎤' });
      } else if (event.error === 'not-allowed') {
        toast.error('Microphone blocked. Please allow browser mic access.');
      } else {
        toast.error(`Speech recognition error: ${event.error}`);
      }
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
      toast('Recording started - speak your response', { icon: '🎤' });
    } catch {
      toast.error('Failed to initiate speech recognition');
      setIsRecording(false);
    }
  }, [isRecording, answerText, setAnswerText]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  if (terminated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070b14] text-slate-100 p-4">
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="surface-card rounded-2xl p-8 max-w-md text-center border border-slate-800 shadow-modal">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 border ${
            isTimeout ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}>
            {isTimeout ? <FiClock className="w-6 h-6" /> : <FiAlertTriangle className="w-6 h-6" />}
          </div>
          <h2 className="text-xl font-bold text-white mb-2 font-display">
            {isTimeout ? "Session Completed" : 'Interview Terminated'}
          </h2>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">{terminationReason}</p>
          <div className="flex items-center justify-center gap-2 text-xs font-mono text-indigo-400">
            <div className="w-3.5 h-3.5 border-2 border-indigo-400/30 border-t-indigo-400 rounded-full animate-spin" />
            <span>Compiling your interview report...</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#070b14] text-slate-100">
      {/* Precision Topbar */}
      <header className="nav-blur sticky top-0 z-30 shrink-0">
        <div className="max-w-full mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 live-indicator" />
              <span className="text-xs font-mono font-semibold text-slate-200">
                ASSESSMENT IN PROGRESS
              </span>
            </div>
            <span className="text-slate-700 hidden sm:inline">&bull;</span>
            <span className="text-xs text-slate-400 font-medium hidden sm:inline truncate max-w-xs">
              {config?.role} ({config?.roundType})
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Timer countdown pill */}
            {remaining !== null ? (
              <div
                className={`px-3 py-1 rounded-md font-mono text-xs font-bold tabular-nums border flex items-center gap-1.5 ${
                  remaining < 60
                    ? 'bg-rose-500/15 border-rose-500/30 text-rose-400 animate-pulse'
                    : 'bg-slate-900 border-slate-800 text-slate-200'
                }`}
              >
                <FiClock className="w-3.5 h-3.5 text-slate-400" />
                <span>{formatTime(remaining)}</span>
              </div>
            ) : (
              <span className="text-[11px] font-mono text-slate-500 px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                UNTIMED SESSION
              </span>
            )}

            {/* Proctoring Status Pill */}
            <div
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono border flex items-center gap-1.5 ${
                faceCount === 1
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : faceCount > 1
                  ? 'bg-rose-500/15 border-rose-500/30 text-rose-400 animate-pulse'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
              }`}
            >
              <FiMonitor className="w-3.5 h-3.5" />
              <span>
                {faceCount === 1 && 'PROCTORED &bull; VERIFIED'}
                {faceCount > 1 && `WARN: ${faceCount} FACES (${multipleFaceWarningCount}/2)`}
                {faceCount === 0 && `WARN: NO FACE (${noFaceWarningCount}/2)`}
              </span>
            </div>

            {/* Fullscreen Toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? <FiMinimize2 className="w-3.5 h-3.5" /> : <FiMaximize2 className="w-3.5 h-3.5" />}
            </button>

            {/* End Session Early */}
            <button
              onClick={() => setShowEndConfirm(true)}
              className="px-3 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-semibold transition-colors"
            >
              End Session
            </button>
          </div>
        </div>
      </header>

      {/* Main Assessment Workbench */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Column: Problem, Answer Studio, & Terminal */}
        <div className="flex-1 flex flex-col p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Previous Questions Toggle if exists */}
          {transcript.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setShowHistoryDrawer(!showHistoryDrawer)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0b1120] border border-slate-800 text-xs text-slate-400 hover:text-white transition-colors"
              >
                <FiLayers className="w-3.5 h-3.5 text-indigo-400" />
                <span>Previous Questions Answered ({transcript.length})</span>
                {showHistoryDrawer ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />}
              </button>

              <AnimatePresence>
                {showHistoryDrawer && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-3 space-y-3"
                  >
                    {transcript.map((entry, idx) => (
                      <div key={idx} className="surface-card rounded-xl p-4 border border-slate-800 text-xs">
                        <div className="flex items-center gap-2 mb-2 text-indigo-400 font-mono font-semibold">
                          <span>Q{idx + 1}:</span>
                          <span className="text-slate-300 font-sans">{entry.question}</span>
                        </div>
                        <div className="bg-[#070b14] p-3 rounded border border-slate-800/80 font-mono text-slate-400 overflow-x-auto whitespace-pre-wrap">
                          {entry.answer}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Current Question Card */}
          <div className="surface-card rounded-xl p-5 border border-slate-800 shadow-elevated">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  QUESTION {questionNumber}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {config?.category || 'General'}
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 uppercase">
                {isTechnical ? 'Algorithmic / Code Problem' : 'Behavioral & Scenario'}
              </span>
            </div>

            {loading ? (
              <div className="space-y-2 py-2">
                <div className="h-4 bg-slate-800/70 rounded w-3/4 shimmer" />
                <div className="h-4 bg-slate-800/70 rounded w-1/2 shimmer" />
              </div>
            ) : (
              <h3 className="text-base sm:text-lg font-semibold text-white leading-relaxed font-sans">
                {currentQuestion}
              </h3>
            )}
          </div>

          {/* Workspace Body: Technical IDE or Behavioral Voice Studio */}
          {isTechnical ? (
            <div className="surface-card rounded-xl p-5 border border-slate-800 shadow-elevated flex-1 flex flex-col space-y-4">
              {/* IDE Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <FiCode className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider font-mono">
                    Development Sandbox
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Language Selector */}
                  <div className="relative">
                    <select
                      value={language}
                      onChange={(e) => handleLanguageChange(e.target.value)}
                      className="appearance-none pl-3 pr-8 py-1.5 bg-[#070b14] border border-slate-700/80 rounded-lg text-white text-xs font-mono focus:border-indigo-500 transition-colors"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.value} value={l.value}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                    <FiChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
                  </div>

                  {/* Reset Template */}
                  <button
                    type="button"
                    onClick={() => {
                      setCodeAnswer(DEFAULT_TEMPLATES[language] || DEFAULT_TEMPLATES.python);
                      setCodeOutput(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-medium text-slate-300 hover:text-white transition-colors"
                    title="Reset to boilerplate code"
                  >
                    <FiRefreshCw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>

                  {/* Run Code Button */}
                  <button
                    type="button"
                    onClick={handleRunCode}
                    disabled={runningCode}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-subtle transition-all disabled:opacity-50"
                  >
                    {runningCode ? (
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <FiPlay className="w-3.5 h-3.5 fill-white" />
                    )}
                    <span>Run Solution</span>
                  </button>
                </div>
              </div>

              {/* Code Editor */}
              <CodeEditor
                value={codeAnswer}
                onChange={setCodeAnswer}
                language={language}
                placeholder="// Write your implementation here..."
                className="flex-1 min-h-[300px]"
                onFilesChange={setCodeFiles}
                files={codeFiles}
              />

              {/* Terminal Output */}
              {codeOutput && (
                <div className="rounded-xl border border-slate-800 bg-[#060910] p-4 text-xs font-mono">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-slate-500">
                    <span className="flex items-center gap-1.5 text-slate-400">
                      <FiTerminal className="w-3.5 h-3.5 text-indigo-400" />
                      Execution Output
                    </span>
                    {codeOutput.code !== undefined && (
                      <span className={codeOutput.code === 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        Exit Status: {codeOutput.code}
                      </span>
                    )}
                  </div>

                  {codeOutput.code === -1 ? (
                    <p className="text-rose-400 whitespace-pre-wrap">Code execution error: {codeOutput.stderr || codeOutput.error || 'Unknown execution error'}</p>
                  ) : codeOutput.error ? (
                    <p className="text-rose-400 whitespace-pre-wrap">{codeOutput.error}</p>
                  ) : codeOutput.stdout !== undefined || codeOutput.stderr !== undefined ? (
                    <div className="space-y-1.5">
                      {codeOutput.stderr && codeOutput.stderr.trim().length > 0 && (
                        <pre className="text-rose-400 whitespace-pre-wrap">{codeOutput.stderr}</pre>
                      )}
                      {codeOutput.stdout && codeOutput.stdout.trim().length > 0 && (
                        <pre className="text-emerald-400 whitespace-pre-wrap">{codeOutput.stdout}</pre>
                      )}
                      {(!codeOutput.stderr || codeOutput.stderr.trim().length === 0) && (!codeOutput.stdout || codeOutput.stdout.trim().length === 0) && codeOutput.code === 0 && (
                        <p className="text-slate-500 italic">Program executed successfully with no output.</p>
                      )}
                    </div>
                  ) : (
                    <pre className="text-slate-300 whitespace-pre-wrap">{String(codeOutput)}</pre>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Behavioral / Scenario Studio */
            <div className="surface-card rounded-xl p-5 border border-slate-800 shadow-elevated flex-1 flex flex-col space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <FiMic className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider font-mono">
                    Speech & Verbal Formulation
                  </span>
                </div>

                {speechSupported && (
                  <button
                    type="button"
                    onClick={toggleRecording}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      isRecording
                        ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse shadow-subtle'
                        : 'bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <FiMicOff className="w-3.5 h-3.5" />
                        <span>Stop Voice Recording</span>
                      </>
                    ) : (
                      <>
                        <FiMic className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Record Verbal Answer</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Real-time Listening Stream Banner */}
              {isRecording && transcriptText && (
                <div className="p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300 space-y-1">
                  <span className="font-mono text-[10px] uppercase font-bold text-indigo-400">
                    Live Acoustic Stream:
                  </span>
                  <p className="italic">{transcriptText}</p>
                </div>
              )}

              {/* Text Area for verbal transcription / typing */}
              <textarea
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder={
                  isRecording
                    ? 'Listening... Your spoken answer is being transcribed in real-time.'
                    : 'Articulate your response here, or click Record Verbal Answer to transcribe speech automatically...'
                }
                className="w-full flex-1 min-h-[220px] p-4 bg-[#070b14] border border-slate-800 rounded-xl text-slate-100 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 placeholder-slate-600 resize-none leading-relaxed"
              />

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>
                  Words: {answerText.trim() ? answerText.trim().split(/\s+/).length : 0} &bull; Recommended framework: STAR (Situation, Task, Action, Result)
                </span>
                <span>Type or speak naturally</span>
              </div>
            </div>
          )}

          {/* Bottom Assessment Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={handleNextQuestion}
              className="flex-1 py-3 px-4 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <FiSend className="w-4 h-4" />
              <span>Next Assessment Question</span>
            </button>

            <button
              type="button"
              onClick={() => setShowEndConfirm(true)}
              className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-subtle hover:shadow transition-all"
            >
              <FiSquare className="w-4 h-4 fill-white" />
              <span>Submit & Generate Evaluation Report</span>
            </button>
          </div>
        </div>

        {/* Right Column: Live Proctoring & Integrity Telemetry */}
        <div className="hidden lg:flex w-80 border-l border-slate-800/80 bg-[#090d16] flex-col p-5 overflow-y-auto space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <FiShield className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-200">
                Integrity Monitor
              </span>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-400 live-indicator" />
          </div>

          {/* Live Viewfinder */}
          <div className="relative aspect-video rounded-xl overflow-hidden bg-[#070b14] border border-slate-800 shadow-inner">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full"
              style={{ transform: 'scaleX(-1)' }}
            />
            {!detectorReady && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#070b14]/80 text-xs font-mono text-slate-400">
                Initializing Vision Tasks...
              </div>
            )}
          </div>

          {/* Live Telemetry Card */}
          <div className="space-y-2.5 text-xs">
            <div
              className={`p-3 rounded-lg border flex items-center justify-between ${
                faceCount === 1
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : faceCount > 1
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
              }`}
            >
              <span className="font-medium">Candidate Face Status</span>
              <span className="font-mono text-[11px] font-semibold">
                {faceCount === 1 ? '1 Verified' : faceCount > 1 ? `${faceCount} Faces` : 'Searching'}
              </span>
            </div>

            <div className="surface-card rounded-lg p-3 border border-slate-800 space-y-2 font-mono text-[11px]">
              <div className="flex justify-between text-slate-400">
                <span>Multiple-Face Warnings:</span>
                <span className={multipleFaceWarningCount > 0 ? 'text-rose-400' : 'text-slate-300'}>
                  {multipleFaceWarningCount} / 2
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>No-Face Warnings:</span>
                <span className={noFaceWarningCount > 0 ? 'text-rose-400' : 'text-slate-300'}>
                  {noFaceWarningCount} / 2
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Fullscreen Discipline:</span>
                <span className="text-emerald-400">Enforced</span>
              </div>
            </div>
          </div>

          {/* Proctoring Rules Summary */}
          <div className="surface-card rounded-xl p-4 border border-slate-800 text-[11px] text-slate-400 space-y-2">
            <span className="font-mono font-semibold text-slate-300 uppercase tracking-wider block">
              Exam Constraints
            </span>
            <p>&bull; Remain centered in webcam view.</p>
            <p>&bull; Tab-switching triggers automatic termination.</p>
            <p>&bull; Exiting fullscreen more than once terminates session.</p>
            <p>&bull; Zero video uploaded (processed on-device).</p>
          </div>
        </div>
      </main>

      {/* End Interview Confirmation Modal */}
      <AnimatePresence>
        {showEndConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
            onClick={() => setShowEndConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="surface-card rounded-2xl p-6 max-w-sm w-full text-center border border-slate-800 shadow-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-12 h-12 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto mb-4 text-indigo-400">
                <FiSquare className="w-5 h-5 fill-indigo-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1.5 font-display">Finish Interview?</h3>
              <p className="text-slate-400 text-xs mb-6 leading-relaxed">
                Your code and verbal answers will be compiled into a detailed interview summary.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowEndConfirm(false)}
                  className="flex-1 py-2 px-3 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  Resume Session
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEndConfirm(false);
                    handleEndInterview();
                  }}
                  className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors shadow-subtle"
                >
                  Generate Report
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
