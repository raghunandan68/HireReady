import React, { useRef, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { initializeFaceDetector, detectFaces, drawDetections, disposeFaceDetector } from '../services/faceDetection';
import { FiCamera, FiMic, FiMicOff, FiCheck, FiX, FiArrowLeft, FiArrowRight, FiShield, FiVolume2 } from 'react-icons/fi';
import toast from 'react-hot-toast';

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

  // Start camera
  const startCamera = useCallback(async () => {
    try {
      setCameraError('');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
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

  // Test microphone - actually record and verify audio levels
  const checkMic = useCallback(async () => {
    let stream: MediaStream | null = null;
    let audioContext: AudioContext | null = null;

    try {
      setMicError('');
      setMicTesting(true);

      stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Create AudioContext and resume it (browsers suspend until user gesture)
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

      // Check audio levels for 2 seconds
      await new Promise<void>((resolve) => {
        const interval = setInterval(() => {
          analyser.getByteFrequencyData(dataArray);
          // Calculate RMS (root mean square) for better level detection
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
        setMicError('Microphone is not picking up sound. Try speaking louder or check your mic settings.');
        toast.error('No audio detected - speak into your mic');
      }
      setMicTesting(false);
    } catch (err: any) {
      let msg = 'Microphone access denied.';
      if (err?.name === 'NotAllowedError') {
        msg = 'Microphone blocked by browser. Click the lock icon in the address bar and allow microphone access.';
      } else if (err?.name === 'NotFoundError') {
        msg = 'No microphone found. Please connect a microphone and try again.';
      } else if (err?.name === 'NotReadableError') {
        msg = 'Microphone is being used by another app. Close other apps using the mic and try again.';
      }
      setMicError(msg);
      toast.error(msg);
      setMicTesting(false);
    } finally {
      // Always clean up
      if (stream) stream.getTracks().forEach(t => t.stop());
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
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const allPassed = cameraReady && micReady && faceCount === 1;

  const getCameraStatusMessage = () => {
    if (faceCount === 1) return { text: '1 person detected - verified', type: 'success' };
    if (faceCount > 1) return { text: `Multiple faces detected - only 1 person allowed in the interview`, type: 'error' };
    return { text: 'No face detected - 1 person is required for the interview', type: 'warning' };
  };

  const cameraStatus = getCameraStatusMessage();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="glass border-b border-dark-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 rounded-lg hover:bg-dark-800 text-dark-400 hover:text-white transition-colors">
            <FiArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <FiShield className="w-5 h-5 text-primary-400" />
            <h1 className="text-lg font-semibold text-white">Secure Verification</h1>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-4xl">
          <p className="text-center text-dark-400 mb-8">Verify your camera and microphone before entering the interview room.</p>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Camera Check */}
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${cameraReady ? 'bg-green-500/20' : 'bg-dark-800'}`}>
                  {cameraReady ? <FiCheck className="w-4 h-4 text-green-400" /> : <FiCamera className="w-4 h-4 text-dark-400" />}
                </div>
                <h3 className="font-semibold text-white">Camera Check</h3>
              </div>

              <div className="relative aspect-video bg-dark-900 rounded-xl overflow-hidden mb-4">
                <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
                <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" style={{ transform: 'scaleX(-1)' }} />
                {!cameraReady && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <FiCamera className="w-12 h-12 text-dark-600 mb-3" />
                    <p className="text-dark-500 text-sm">Camera preview</p>
                  </div>
                )}
                {cameraReady && (
                  <div className="absolute top-3 right-3">
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                      faceCount === 1 ? 'bg-green-500/20 text-green-400' :
                      faceCount > 1 ? 'bg-red-500/20 text-red-400' :
                      'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {faceCount === 1 ? '1 Person Detected' :
                       faceCount > 1 ? `${faceCount} Faces - Not Allowed` :
                       'No Face Found'}
                    </div>
                  </div>
                )}
              </div>

              {cameraError && <p className="text-red-400 text-sm mb-3">{cameraError}</p>}

              {!cameraReady ? (
                <button onClick={startCamera} className="w-full py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium transition-colors">
                  Enable Camera
                </button>
              ) : faceCount === 1 ? (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm">
                  <FiCheck className="w-4 h-4 shrink-0" /> {cameraStatus.text}
                </div>
              ) : faceCount > 1 ? (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  <FiX className="w-4 h-4 shrink-0" /> {cameraStatus.text}
                </div>
              ) : (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-sm">
                  <FiCamera className="w-4 h-4 shrink-0" /> {cameraStatus.text}
                </div>
              )}
            </div>

            {/* Microphone Check */}
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${micReady ? 'bg-green-500/20' : 'bg-dark-800'}`}>
                  {micReady ? <FiCheck className="w-4 h-4 text-green-400" /> : <FiMic className="w-4 h-4 text-dark-400" />}
                </div>
                <h3 className="font-semibold text-white">Microphone Check</h3>
              </div>

              <div className="aspect-video bg-dark-900 rounded-xl flex flex-col items-center justify-center mb-4">
                {/* Audio level visualizer */}
                <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 transition-all duration-200 ${
                  micTesting ? 'bg-primary-600/30' : micReady ? 'bg-green-500/20' : 'bg-dark-800'
                }`}>
                  {micTesting ? (
                    <div className="flex items-end gap-1 h-8">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="w-1.5 bg-primary-400 rounded-full transition-all duration-100"
                          style={{
                            height: `${Math.max(4, Math.min(32, micLevel * 0.8 + Math.random() * 8))}px`,
                          }}
                        />
                      ))}
                    </div>
                  ) : micReady ? (
                    <FiVolume2 className="w-10 h-10 text-green-400" />
                  ) : (
                    <FiMic className="w-10 h-10 text-dark-500" />
                  )}
                </div>
                <p className="text-dark-400 text-sm">
                  {micTesting ? 'Recording test audio... speak now' :
                   micReady ? 'Microphone is working!' :
                   'Click below to test your microphone'}
                </p>
              </div>

              {micError && <p className="text-red-400 text-sm mb-3">{micError}</p>}

              {!micReady ? (
                <button
                  onClick={checkMic}
                  disabled={micTesting}
                  className="w-full py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {micTesting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Testing Microphone...
                    </>
                  ) : (
                    'Test Microphone'
                  )}
                </button>
              ) : (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm">
                  <FiCheck className="w-4 h-4 shrink-0" /> Microphone verified - audio working
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-8 py-3 border border-dark-600 hover:border-dark-500 text-dark-300 hover:text-white rounded-xl font-medium transition-all"
            >
              Cancel
            </button>
            <motion.button
              whileHover={allPassed ? { scale: 1.02 } : {}}
              whileTap={allPassed ? { scale: 0.98 } : {}}
              onClick={() => {
                if (!allPassed) return;
                // Enter fullscreen before navigating
                document.documentElement.requestFullscreen().catch(() => {});
                navigate('/interview');
              }}
              disabled={!allPassed}
              className={`px-8 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
                allPassed
                  ? 'bg-gradient-to-r from-primary-600 to-purple-600 text-white shadow-lg hover:shadow-xl'
                  : 'bg-dark-800 text-dark-500 cursor-not-allowed'
              }`}
            >
              Enter Interview Room <FiArrowRight className="w-4 h-4" />
            </motion.button>
          </div>

          {!allPassed && (
            <p className="text-center text-dark-500 text-sm mt-4">
              {!cameraReady && !micReady && 'Enable camera (1 face) and microphone to proceed'}
              {cameraReady && faceCount !== 1 && !micReady && 'Fix camera (need exactly 1 face) and test microphone'}
              {cameraReady && faceCount !== 1 && micReady && 'Fix camera: need exactly 1 face in view'}
              {cameraReady && faceCount === 1 && !micReady && 'Test your microphone to proceed'}
              {!cameraReady && micReady && 'Enable camera to proceed'}
            </p>
          )}
        </motion.div>
      </main>
    </div>
  );
}
