import { FaceDetector, FilesetResolver, Detection } from '@mediapipe/tasks-vision';

let faceDetector: FaceDetector | null = null;

export async function initializeFaceDetector(): Promise<FaceDetector> {
  if (faceDetector) return faceDetector;

  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
  );

  faceDetector = await FaceDetector.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite',
      delegate: 'GPU',
    },
    runningMode: 'VIDEO',
    minDetectionConfidence: 0.5,
  });

  return faceDetector;
}

export interface DetectionResult {
  count: number;
  detections: Detection[];
}

export async function detectFaces(
  videoElement: HTMLVideoElement,
  timestamp: number
): Promise<DetectionResult> {
  try {
    if (!faceDetector) {
      await initializeFaceDetector();
    }
    const result = faceDetector!.detectForVideo(videoElement, timestamp);
    return { count: result.detections.length, detections: result.detections };
  } catch (error) {
    console.error('Face detection error:', error);
    return { count: 0, detections: [] };
  }
}

export function drawDetections(
  ctx: CanvasRenderingContext2D,
  detections: Detection[],
  videoWidth: number,
  videoHeight: number,
  canvasWidth: number,
  canvasHeight: number
): void {
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  const scaleX = canvasWidth / videoWidth;
  const scaleY = canvasHeight / videoHeight;

  for (const detection of detections) {
    const bbox = detection.boundingBox;
    if (!bbox) continue;

    const x = bbox.originX * scaleX;
    const y = bbox.originY * scaleY;
    const w = bbox.width * scaleX;
    const h = bbox.height * scaleY;

    const isViolation = detections.length > 1;

    ctx.strokeStyle = isViolation ? '#ef4444' : '#22c55e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    const confidence = detection.categories?.[0]?.score;
    const label = confidence !== undefined ? `${Math.round(confidence * 100)}%` : '';
    if (label) {
      ctx.fillStyle = isViolation ? '#ef4444' : '#22c55e';
      ctx.fillRect(x, y - 20, ctx.measureText(label).width + 8, 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = '12px Inter, sans-serif';
      ctx.fillText(label, x + 4, y - 6);
    }
  }
}

export function disposeFaceDetector(): void {
  if (faceDetector) {
    faceDetector.close();
    faceDetector = null;
  }
}
