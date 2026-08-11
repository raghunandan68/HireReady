import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  FiRefreshCw
} from 'react-icons/fi';
import CodeEditor, { DEFAULT_TEMPLATES } from '../components/CodeEditor';

const LANGUAGES = [
  { label: 'Python', value: 'python' },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'TypeScript', value: 'typescript' },
  { label: 'Java', value: 'java' },
  { label: 'C', value: 'c' },
  { label: 'C++', value: 'c++' },
  { label: 'C#', value: 'c#' },
  { label: 'Go', value: 'go' },
  { label: 'Rust', value: 'rust' },
  { label: 'Ruby', value: 'ruby' },
  { label: 'PHP', value: 'php' },
  { label: 'Swift', value: 'swift' },
  { label: 'Kotlin', value: 'kotlin' },
  { label: 'Scala', value: 'scala' },
  { label: 'R', value: 'r' },
  { label: 'Perl', value: 'perl' },
  { label: 'Lua', value: 'lua' },
  { label: 'Haskell', value: 'haskell' },
  { label: 'Dart', value: 'dart' },
  { label: 'Elixir', value: 'elixir' },
  { label: 'Bash', value: 'bash' },
  { label: 'Julia', value: 'julia' },
  { label: 'Groovy', value: 'groovy' },
  { label: 'PowerShell', value: 'powershell' },
  { label: 'Fortran', value: 'fortran' },
  { label: 'Pascal', value: 'pascal' },
  { label: 'OCaml', value: 'ocaml' },
  { label: 'Clojure', value: 'clojure' },
  { label: 'Zig', value: 'zig' },
  { label: 'Nim', value: 'nim' },
  { label: 'Objective-C', value: 'objective-c' },
  { label: 'CoffeeScript', value: 'coffeescript' },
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

  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage);
    setCodeAnswer(DEFAULT_TEMPLATES[newLanguage] || DEFAULT_TEMPLATES.python);
  };

  const [isFullscreen, setIsFullscreen] = useState(() => !!document.fullscreenElement);
  const [questionNumber, setQuestionNumber] = useState(1);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [transcriptText, setTranscriptText] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);

  const isTechnical = config?.roundType?.includes('Technical');

  const terminateInterview = useCallback((reason: string, timeout = false) => {
    if (terminatedRef.current) return;
    terminatedRef.current = true;
    setTerminated(true);
    setTerminationReason(reason);
    setIsTimeout(timeout);
    if (timeout) {
      toast('Time\'s up! Auto-submitting your interview...', { icon: '⏱️', duration: 3000 });
    } else {
      toast.error('Interview terminated: ' + reason);
    }
    setTimeout(() => {
      addToTranscript({ question: currentQuestion || 'N/A', answer: reason });
      navigate('/feedback');
    }, 2000);
  }, [addToTranscript, currentQuestion, navigate]);

  useEffect(() => {
    initializeFaceDetector().then(() => setDetectorReady(true)).catch(console.error);
    return () => { disposeFaceDetector(); };
  }, []);

  // Auto-enter fullscreen on mount (fallback if VerificationPage request failed)
  useEffect(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(() => {
        // Fullscreen blocked - user may need to click the fullscreen button
      });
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
        // Camera access denied - proctoring will be limited
      }
    };
    startCam();
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      streamRef.current?.getTracks().forEach(t => t.stop());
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
              terminateInterview(`Multiple people detected (${result.count} faces). Interview terminated after 2 warnings.`);
            } else {
              toast(`Warning: Multiple faces detected (${result.count} faces). 1 warning remaining before termination.`, { icon: '⚠️', duration: 5000 });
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
              terminateInterview('No face detected. Interview terminated after 2 warnings.');
            } else {
              toast('Warning: No face detected for 10 seconds. 1 warning remaining before termination.', { icon: '⚠️', duration: 5000 });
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

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && !terminatedRef.current) {
        terminateInterview('Tab switching detected. Cheating violation.');
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !terminatedRef.current) {
        e.preventDefault();

        localEscCountRef.current++;
        incrementEscCount();

        if (localEscCountRef.current >= 2) {
          terminateInterview('Escape key pressed twice. Violation.');
        } else {
          toast(`Press ESC again to terminate. (${localEscCountRef.current}/2)`, { icon: '⚠️' });
        }
      }
    };

    const handleFullscreen = () => {
      if (!document.fullscreenElement && !terminatedRef.current) {
        localFullscreenCountRef.current++;

        if (localFullscreenCountRef.current >= 2) {
          terminateInterview('Exited fullscreen twice. Violation.');
        } else {
          toast('Don\'t exit fullscreen. Press again to terminate. (1/2)', { icon: '⚠️' });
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

  // Check speech recognition support
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }
    // Speech recognition requires HTTPS or localhost
    const isSecure = window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (!isSecure) {
      setSpeechSupported(false);
    }
  }, []);

  // Cleanup speech recognition on unmount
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
      } else {
        setAnswerText('');
      }
      setCodeOutput(null);
      setTranscriptText('');
    } catch {
      toast.error('Failed to generate question');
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
      toast.error('Write some code first');
      return;
    }
    setRunningCode(true);
    try {
      const result = await interviewAPI.executeCode({ language, code: codeAnswer });
      setCodeOutput(result);
    } catch {
      toast.error('Code execution failed');
    }
    setRunningCode(false);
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
      toast('Recording stopped', { icon: '🎤' });
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Speech recognition not supported in this browser. Use Chrome, Edge, or Safari.');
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
        toast('No speech detected. Make sure your mic is working and try again.', { icon: '🎤' });
      } else if (event.error === 'not-allowed') {
        toast.error('Microphone blocked. Click the lock icon in the address bar and allow microphone access.');
      } else if (event.error === 'network') {
        toast.error('Network error. Speech recognition requires internet connection.');
      } else if (event.error === 'aborted') {
        // User stopped or restarted - ignore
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
      toast('Recording started - speak your answer now', { icon: '🎤' });
    } catch (err) {
      toast.error('Failed to start speech recognition');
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
      <div className="min-h-screen flex items-center justify-center">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass rounded-2xl p-12 text-center max-w-md">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${
            isTimeout ? 'bg-blue-500/20' : 'bg-red-500/20'
          }`}>
            {isTimeout ? (
              <FiClock className="w-10 h-10 text-blue-400" />
            ) : (
              <FiAlertTriangle className="w-10 h-10 text-red-400" />
            )}
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">
            {isTimeout ? "Time's Up!" : 'Interview Terminated'}
          </h2>
          <p className="text-dark-400 mb-6">{terminationReason}</p>
          <p className="text-dark-500 text-sm">Redirecting to feedback...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="glass border-b border-dark-700/50 sticky top-0 z-30">
        <div className="max-w-full mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500 live-indicator" />
            <h1 className="text-sm sm:text-base font-semibold text-white truncate">
              {config?.role} - {config?.roundType}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {remaining !== null ? (
              <div className={`px-3 py-1.5 rounded-lg font-mono text-sm font-bold ${
                remaining < 60 ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-dark-800 text-white'
              }`}>
                <FiClock className="inline w-3.5 h-3.5 mr-1" />
                {formatTime(remaining)}
              </div>
            ) : (
              <span className="text-dark-500 text-sm italic">No Timer</span>
            )}

            <div className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              faceCount === 1 ? 'bg-green-500/10 text-green-400' :
              faceCount > 1 ? 'bg-red-500/10 text-red-400 animate-pulse' :
              'bg-yellow-500/10 text-yellow-400'
            }`}>
              <FiMonitor className="inline w-3.5 h-3.5 mr-1" />
              {faceCount === 1 && 'Face OK'}
              {faceCount > 1 && `${faceCount} Faces! (Warn ${multipleFaceWarningCount}/2)`}
              {faceCount === 0 && `No Face (Warn ${noFaceWarningCount}/2)`}
            </div>

            <button onClick={toggleFullscreen} className="p-1.5 rounded-lg hover:bg-dark-800 text-dark-400 hover:text-white transition-colors">
              {isFullscreen ? <FiMinimize2 className="w-4 h-4" /> : <FiMaximize2 className="w-4 h-4" />}
            </button>

            <button
              onClick={() => terminateInterview('Candidate ended interview manually.')}
              className="px-3 py-1.5 rounded-lg bg-red-600/20 text-red-400 hover:bg-red-600/30 text-xs font-medium transition-colors"
            >
              End Early
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex">
        {/* Left: Main Content */}
        <div className="flex-1 flex flex-col p-4 sm:p-6 overflow-y-auto">
          {/* Transcript History */}
          {transcript.length > 0 && (
            <div className="mb-6 space-y-4">
              {transcript.map((entry, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary-600/20 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-primary-400">Q{i + 1}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-dark-200 text-sm mb-2">{entry.question}</p>
                      <div className="bg-dark-900/50 rounded-lg p-3">
                        <p className="text-dark-400 text-xs mb-1 font-medium">Your Answer:</p>
                        {isTechnical ? (
                          <pre className="text-sm text-dark-200 font-mono overflow-x-auto whitespace-pre-wrap">{entry.answer}</pre>
                        ) : (
                          <p className="text-dark-200 text-sm">{entry.answer}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Current Question */}
          <div className="glass rounded-2xl p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <span className="px-2.5 py-1 rounded-lg bg-primary-600/20 text-primary-400 text-xs font-bold">
                Q{questionNumber}
              </span>
              <span className="text-dark-400 text-sm">
                {isTechnical ? 'Technical Question' : 'Behavioral Question'}
              </span>
            </div>

            {loading ? (
              <div className="space-y-3">
                <div className="h-4 bg-dark-800 rounded w-3/4 shimmer" />
                <div className="h-4 bg-dark-800 rounded w-1/2 shimmer" />
              </div>
            ) : (
              <p className="text-white text-base leading-relaxed">{currentQuestion}</p>
            )}
          </div>

          {/* Answer Section */}
          {isTechnical ? (
            <div className="glass rounded-2xl p-6 flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FiCode className="w-4 h-4 text-primary-400" />
                  <span className="font-semibold text-white text-sm">Code Editor</span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    className="px-3 py-1.5 bg-dark-900/50 border border-dark-700 rounded-lg text-white text-sm focus:border-primary-500 max-w-[160px]"
                  >
                    {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                  </select>
                  <button
                    onClick={() => {
                      setCodeAnswer(DEFAULT_TEMPLATES[language] || DEFAULT_TEMPLATES.python);
                      setCodeOutput(null);
                    }}
                    className="px-3 py-1.5 bg-dark-800 hover:bg-dark-700 text-dark-300 hover:text-white rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors border border-dark-600"
                    title="Reset code to template"
                  >
                    <FiRefreshCw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                  <button
                    onClick={handleRunCode}
                    disabled={runningCode}
                    className="px-4 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {runningCode ? <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <FiPlay className="w-3.5 h-3.5" />}
                    Run
                  </button>
                </div>
              </div>

              <CodeEditor
                value={codeAnswer}
                onChange={setCodeAnswer}
                language={language}
                placeholder="// Write your code here..."
                className="flex-1 min-h-[300px]"
              />

              {codeOutput && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4">
                  <div className="bg-dark-950 border border-dark-700 rounded-xl p-4">
                    <p className="text-xs font-medium text-dark-500 mb-2">Output</p>
                    {typeof codeOutput === 'object' && codeOutput.error ? (
                      <p className="text-red-400 text-sm font-mono">{codeOutput.error}</p>
                    ) : typeof codeOutput === 'object' ? (
                      <>
                        {codeOutput.code !== 0 && (
                          <p className="text-red-400 text-sm mb-1">Exit Code: {codeOutput.code}</p>
                        )}
                        {codeOutput.stderr && <pre className="text-red-300 text-sm font-mono whitespace-pre-wrap">{codeOutput.stderr}</pre>}
                        {codeOutput.stdout && <pre className="text-green-300 text-sm font-mono whitespace-pre-wrap">{codeOutput.stdout}</pre>}
                        {!codeOutput.stdout && !codeOutput.stderr && codeOutput.code === 0 && (
                          <p className="text-dark-400 text-sm">Execution successful (no output)</p>
                        )}
                      </>
                    ) : (
                      <pre className="text-dark-200 text-sm font-mono whitespace-pre-wrap">{String(codeOutput)}</pre>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          ) : (
            /* HR / Behavioral Answer with Voice Input */
            <div className="glass rounded-2xl p-6 flex-1">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FiMic className="w-4 h-4 text-primary-400" />
                  <span className="font-semibold text-white text-sm">Your Answer</span>
                </div>
                {speechSupported && (
                  <button
                    onClick={toggleRecording}
                    className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all ${
                      isRecording
                        ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse'
                        : 'bg-dark-800 hover:bg-dark-700 text-dark-300 hover:text-white border border-dark-600 hover:border-dark-500'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <FiMicOff className="w-4 h-4" />
                        Stop Recording
                      </>
                    ) : (
                      <>
                        <FiMic className="w-4 h-4" />
                        Record Voice Answer
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Live transcription preview */}
              {isRecording && transcriptText && (
                <div className="mb-3 p-3 rounded-xl bg-primary-600/10 border border-primary-500/20">
                  <p className="text-xs font-medium text-primary-400 mb-1">Listening...</p>
                  <p className="text-dark-200 text-sm">{transcriptText}</p>
                </div>
              )}

              {!speechSupported && (
                <div className="mb-3 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-sm">
                  Speech recognition is not supported in this browser. Please type your answer.
                </div>
              )}

              <textarea
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                className="w-full min-h-[200px] bg-dark-900/50 border border-dark-700 rounded-xl p-4 text-white resize-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 placeholder-dark-600"
                placeholder={isRecording ? 'Speak your answer - it will appear here...' : 'Type your answer here, or use the Record button above...'}
              />

              <p className="text-dark-500 text-xs mt-2">
                {isRecording ? 'Speak clearly into your microphone. Click Stop when done.' : 'You can type your answer or use voice recording.'}
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4 mt-6">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleNextQuestion}
              className="flex-1 py-3 bg-dark-800 hover:bg-dark-700 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-colors border border-dark-600"
            >
              <FiSend className="w-4 h-4" /> Next Question
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleEndInterview}
              className="flex-1 py-3 bg-gradient-to-r from-primary-600 to-purple-600 hover:from-primary-500 hover:to-purple-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg"
            >
              <FiSquare className="w-4 h-4" /> End & Get Feedback
            </motion.button>
          </div>
        </div>

        {/* Right: Proctoring Sidebar */}
        <div className="hidden lg:flex w-72 border-l border-dark-700/50 glass flex-col p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 rounded-full bg-red-500 live-indicator" />
            <span className="text-xs font-semibold text-dark-300 uppercase tracking-wider">Proctoring</span>
          </div>

          <div className="relative rounded-xl overflow-hidden bg-dark-900 aspect-video mb-3">
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full"
              style={{ transform: 'scaleX(-1)' }}
            />
            {!detectorReady && (
              <div className="absolute inset-0 flex items-center justify-center bg-dark-900/80">
                <div className="w-6 h-6 border-2 border-primary-400/30 border-t-primary-400 rounded-full animate-spin" />
              </div>
            )}
          </div>

          <div className={`p-3 rounded-xl text-sm font-medium ${
            faceCount === 1 ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
            faceCount > 1 ? 'bg-red-500/10 text-red-400 border border-red-500/20 animate-pulse' :
            'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
          }`}>
            {faceCount === 1 && 'Face detected - monitoring active'}
            {faceCount > 1 && `${faceCount} faces detected - Warning ${multipleFaceWarningCount}/2`}
            {faceCount === 0 && `No face detected - Warning ${noFaceWarningCount}/2`}
          </div>

          <div className="mt-4 space-y-2 text-xs text-dark-500">
            <p>• Stay in camera view</p>
            <p>• No tab switching</p>
            <p>• Stay in fullscreen</p>
            <p>• Only 1 person allowed (2 warnings then termination)</p>
            <p>• Stay visible (2 warnings then termination)</p>
          </div>
        </div>
      </main>
    </div>
  );
}
