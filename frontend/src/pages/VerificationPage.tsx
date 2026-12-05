import React, { useRef, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { initializeFaceDetector, detectFaces, drawDetections, disposeFaceDetector } from '../services/faceDetection';
import {
  FiCamera, FiMic, FiCheck, FiX, FiArrowLeft, FiArrowRight,
  FiShield, FiVolume2, FiAlertCircle, FiCheckCircle
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import BrandLogo from '../components/BrandLogo';

export default function VerificationPage() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number>(0);

  const [cameraReady, setCameraReady] = useState(false);
  const [micReady, setMicReady] = useState(false);
  const [faceCount, setFaceCount] = useState(0);
  const [cameraError, setCameraError] = useState('');
  const [micError, setMicError] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [detectorLoaded, setDetectorLoaded] = useState(false);
  const [micTesting, setMicTesting] = useState(false);
  const [micLevel, setMicLevel] = useState(0);

  // Load face detector
  useEffect(() => {
    initializeFaceDetector().then(() => setDetectorLoaded(true)).catch(console.error);
    return () => { disposeFaceDetector(); };
  }, []);

  // Face detection loop
  const startDetection = useCallback(() => {
    setDetecting(true);
    const detect = () => {
      if (!videoRef.current || videoRef.current.readyState < 2) {
        animFrameRef.current = requestAnimationFrame(detect);
        return;
      }
      detectFaces(videoRef.current, performance.now()).then((result) => {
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
        animFrameRef.current = requestAnimationFrame(detect);
      });
    };
    detect();
  }, []);

  // Start camera
  const startCamera = useCallback(async () => {
    try {
      setCameraError('');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
        startDetection();
      }
    } catch (err: any) {
      setCameraError('Camera access denied. Please allow camera permissions in your browser settings.');
      toast.error('Camera access denied');
    }
  }, [startDetection]);

  // Test microphone
  const checkMic = useCallback(async () => {
    let stream: MediaStream | null = null;
    let audioContext: AudioContext | null = null;

    try {
      setMicError('');
      setMicTesting(true);

      stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      audioContext = new AudioContext();
      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.3;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      let hasAudio = false;
      let elapsed = 0;

      await new Promise<void>((resolve) => {
        const interval = setInterval(() => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i] * dataArray[i];
          }
          const rms = Math.sqrt(sum / dataArray.length);
          setMicLevel(rms);

          if (rms > 3) hasAudio = true;
          elapsed += 100;
          if (elapsed >= 2000) {
            clearInterval(interval);
            resolve();
          }
        }, 100);
      });

      if (hasAudio) {
        setMicReady(true);
        toast.success('Microphone verified - audio detected!');
      } else {
        setMicError('Microphone is not picking up sound. Speak louder or check input settings.');
        toast.error('No audio detected - speak into your mic');
      }
      setMicTesting(false);
    } catch (err: any) {
      let msg = 'Microphone access denied.';
      if (err?.name === 'NotAllowedError') {
        msg = 'Microphone blocked by browser. Please grant microphone permissions.';
      } else if (err?.name === 'NotFoundError') {
        msg = 'No microphone device found on this system.';
      } else if (err?.name === 'NotReadableError') {
        msg = 'Microphone is being used by another application.';
      }
      setMicError(msg);
      toast.error(msg);
      setMicTesting(false);
    } finally {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (audioContext && audioContext.state !== 'closed') {
        audioContext.close().catch(() => {});
      }
      setMicLevel(0);
    }
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const allPassed = cameraReady && micReady && faceCount === 1;

  return (
    <div className="min-h-screen flex flex-col bg-[#070b14] text-slate-100">
      {/* Header */}
      <header className="nav-blur sticky top-0 z-30">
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
                Pre-Flight Hardware Verification
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono bg-slate-900 border border-slate-800 text-slate-400">
              <FiShield className="w-3.5 h-3.5 text-indigo-400" />
              CLIENT-SIDE VERIFICATION
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 flex flex-col justify-center">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          {/* Instructions Header */}
          <div className="text-center max-w-xl mx-auto mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-white font-display">
              Environment Diagnostics
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1.5 leading-relaxed">
              Verify your camera feed and acoustic input before entering the secure interview environment.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            {/* Bay 1: Optical / Biometric Diagnostics */}
            <div className="surface-card rounded-2xl p-6 border border-slate-800 shadow-elevated flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                        cameraReady && faceCount === 1
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {cameraReady && faceCount === 1 ? (
                        <FiCheck className="w-4 h-4" />
                      ) : (
                        <FiCamera className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">Face Detection</h3>
                      <p className="text-[11px] text-slate-500 font-mono">Camera & Face Detection</p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                      cameraReady && faceCount === 1
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : cameraReady && faceCount > 1
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        : cameraReady && faceCount === 0
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-slate-900 text-slate-500 border border-slate-800'
                    }`}
                  >
                    {!cameraReady
                      ? 'OFFLINE'
                      : faceCount === 1
                      ? '1 PERSON (VERIFIED)'
                      : faceCount > 1
                      ? `${faceCount} FACES (VIOLATION)`
                      : 'NO FACE FOUND'}
                  </span>
                </div>

                {/* Viewfinder Display */}
                <div className="relative aspect-video bg-[#070b14] rounded-xl overflow-hidden border border-slate-800 mb-4 flex items-center justify-center">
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

                  {!cameraReady && (
                    <div className="text-center p-4">
                      <FiCamera className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                      <p className="text-xs text-slate-400">Click below to activate optical feed</p>
                    </div>
                  )}

                  {/* Corner HUD markers */}
                  {cameraReady && (
                    <>
                      <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-indigo-500/60 pointer-events-none" />
                      <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-indigo-500/60 pointer-events-none" />
                      <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-indigo-500/60 pointer-events-none" />
                      <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-indigo-500/60 pointer-events-none" />
                    </>
                  )}
                </div>

                {cameraError && (
                  <p className="text-rose-400 text-xs mb-3 bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/20">
                    {cameraError}
                  </p>
                )}
              </div>

              {!cameraReady ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg text-xs transition-all shadow-subtle"
                >
                  Activate Camera Stream
                </button>
              ) : faceCount === 1 ? (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
                  <FiCheckCircle className="w-4 h-4 shrink-0" />
                  <span>Optical calibration complete &bull; Exactly 1 face tracked</span>
                </div>
              ) : faceCount > 1 ? (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                  <FiAlertCircle className="w-4 h-4 shrink-0" />
                  <span>Multiple faces detected. Only 1 candidate allowed in view.</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
                  <FiAlertCircle className="w-4 h-4 shrink-0" />
                  <span>Position yourself clearly in front of the lens.</span>
                </div>
              )}
            </div>

            {/* Bay 2: Acoustic Level Diagnostics */}
            <div className="surface-card rounded-2xl p-6 border border-slate-800 shadow-elevated flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                        micReady
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {micReady ? (
                        <FiCheck className="w-4 h-4" />
                      ) : (
                        <FiMic className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">Acoustic Input</h3>
                      <p className="text-[11px] text-slate-500 font-mono">Microphone Audio Test</p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                      micReady
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : micTesting
                        ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                        : 'bg-slate-900 text-slate-500 border border-slate-800'
                    }`}
                  >
                    {micReady ? 'VERIFIED' : micTesting ? 'LISTENING (2S)...' : 'NOT TESTED'}
                  </span>
                </div>

                {/* Acoustic Visualizer Bay */}
                <div className="aspect-video bg-[#070b14] rounded-xl border border-slate-800 mb-4 flex flex-col items-center justify-center p-6 text-center">
                  <div
                    className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 transition-colors ${
                      micTesting
                        ? 'bg-indigo-600/20 text-indigo-400'
                        : micReady
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-slate-900 text-slate-600'
                    }`}
                  >
                    {micTesting ? (
                      <div className="flex items-end gap-1 h-6">
                        {[0, 1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className="w-1 bg-indigo-400 rounded-full transition-all duration-75"
                            style={{
                              height: `${Math.max(4, Math.min(24, micLevel * 0.7 + Math.random() * 6))}px`,
                            }}
                          />
                        ))}
                      </div>
                    ) : micReady ? (
                      <FiVolume2 className="w-6 h-6" />
                    ) : (
                      <FiMic className="w-6 h-6" />
                    )}
                  </div>

                  <p className="text-xs text-slate-300 font-medium">
                    {micTesting
                      ? 'Listening to acoustic frequency... Speak now.'
                      : micReady
                      ? 'Acoustic levels verified successfully'
                      : 'Run a 2-second acoustic level check'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Ensures speech-to-text accuracy during behavioral questions.
                  </p>
                </div>

                {micError && (
                  <p className="text-rose-400 text-xs mb-3 bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/20">
                    {micError}
                  </p>
                )}
              </div>

              {!micReady ? (
                <button
                  type="button"
                  onClick={checkMic}
                  disabled={micTesting}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg text-xs transition-all shadow-subtle flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {micTesting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Calibrating Audio Level...</span>
                    </>
                  ) : (
                    <span>Test Microphone Input</span>
                  )}
                </button>
              ) : (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
                  <FiCheckCircle className="w-4 h-4 shrink-0" />
                  <span>Audio transmission verified</span>
                </div>
              )}
            </div>
          </div>

          {/* Verification Status Summary & Enter Room Button */}
          <div className="surface-card rounded-2xl p-6 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-semibold">
                <span
                  className={`w-2 h-2 rounded-full ${
                    allPassed ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span className="text-slate-200">
                  {allPassed
                    ? 'All Hardware & Biometric Checks Passed'
                    : 'Awaiting Hardware Verification'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Entering the room enforces fullscreen mode and initiates anti-cheat monitoring.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="flex-1 sm:flex-none py-2.5 px-4 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!allPassed) return;
                  document.documentElement.requestFullscreen().catch(() => {});
                  navigate('/interview');
                }}
                disabled={!allPassed}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 py-2.5 px-6 rounded-lg text-xs font-semibold transition-all ${
                  allPassed
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-subtle hover:shadow cursor-pointer'
                    : 'bg-slate-900 border border-slate-800 text-slate-600 cursor-not-allowed'
                }`}
              >
                <span>Enter Proctored Room</span>
                <FiArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
