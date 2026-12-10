import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import jsQR from 'jsqr';
import * as ZXingNS from 'html5-qrcode/third_party/zxing-js.umd';
import { IconQR, IconUpload } from './Icons';

const SCAN_INTERVAL_MS = 33; // ~30 checks/sec
const ZXing = ZXingNS.default || ZXingNS;

let cachedZxingReader = null;
const getZxingReader = () => {
  if (cachedZxingReader) return cachedZxingReader;
  if (!ZXing?.MultiFormatReader || !ZXing?.DecodeHintType || !ZXing?.BarcodeFormat) {
    return null;
  }
  const hints = new Map();
  hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.QR_CODE]);
  hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
  cachedZxingReader = new ZXing.MultiFormatReader(false, hints);
  return cachedZxingReader;
};

const decodeCanvasWithJsQR = (ctx, width, height) => {
  const imageData = ctx.getImageData(0, 0, width, height);
  const result = jsQR(imageData.data, width, height, {
    inversionAttempts: 'attemptBoth',
  });
  return result?.data || null;
};

const decodeCanvasWithZXing = (canvas) => {
  const reader = getZxingReader();
  if (!reader) return null;
  try {
    const luminanceSource = new ZXing.HTMLCanvasElementLuminanceSource(canvas);
    const binaryBitmap = new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(luminanceSource));
    const result = reader.decode(binaryBitmap);
    return result?.text || null;
  } catch {
    return null;
  }
};

/**
 * Local adaptive block thresholding using an integral image (handles bright phone screens in dark rooms).
 */
const applyLocalAdaptiveThreshold = (ctx, width, height) => {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const w1 = width + 1;
  const integral = new Int32Array(w1 * (height + 1));
  const gray = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    const yOffset = y * width;
    const intRow = (y + 1) * w1;
    const prevIntRow = y * w1;
    for (let x = 0; x < width; x++) {
      const idx = (yOffset + x) * 4;
      const lum = (77 * data[idx] + 150 * data[idx + 1] + 29 * data[idx + 2]) >> 8;
      gray[yOffset + x] = lum;
      rowSum += lum;
      integral[intRow + x + 1] = integral[prevIntRow + x + 1] + rowSum;
    }
  }

  const radius = Math.max(10, Math.min(24, Math.floor(Math.min(width, height) / 20)));
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    const yOffset = y * width;
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      const count = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        integral[(y1 + 1) * w1 + (x1 + 1)] -
        integral[y0 * w1 + (x1 + 1)] -
        integral[(y1 + 1) * w1 + x0] +
        integral[y0 * w1 + x0];
      const localMean = sum / count;
      const val = gray[yOffset + x] < localMean * 0.91 ? 0 : 255;
      const idx = (yOffset + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
    }
  }

  ctx.putImageData(imageData, 0, 0);
};

/**
 * 3x3 sharpening pass for slightly out-of-focus fixed-focus webcams.
 */
const applySharpen = (ctx, width, height) => {
  const srcData = ctx.getImageData(0, 0, width, height);
  const dstData = ctx.createImageData(width, height);
  const s = srcData.data;
  const d = dstData.data;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        d[i] = s[i];
        d[i + 1] = s[i + 1];
        d[i + 2] = s[i + 2];
        d[i + 3] = 255;
        continue;
      }
      const up = i - width * 4;
      const down = i + width * 4;
      const left = i - 4;
      const right = i + 4;
      for (let c = 0; c < 3; c++) {
        const val = 5 * s[i + c] - s[up + c] - s[down + c] - s[left + c] - s[right + c];
        d[i + c] = val < 0 ? 0 : val > 255 ? 255 : val;
      }
      d[i + 3] = 255;
    }
  }

  ctx.putImageData(dstData, 0, 0);
};

const drawCropped = (ctx, canvas, source, sx, sy, sw, sh, maxDim, mirror = false) => {
  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  if (canvas.width !== dw || canvas.height !== dh) {
    canvas.width = dw;
    canvas.height = dh;
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (mirror) {
    ctx.translate(dw, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return { dw, dh };
};

const FastQRScanner = forwardRef(({
  onScan,
  onError,
  autoStart = false,
  minHeightClass = 'min-h-[260px]',
  idleHint = 'Click Start Camera to scan QR code',
  startButtonLabel = 'Start Camera Scanner',
  captureButtonLabel = 'Capture & Scan QR',
  uploadButtonLabel = 'Upload QR Image',
}, ref) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lastScanTimeRef = useRef(0);
  const passIndexRef = useRef(0);
  const scanLockRef = useRef(false);
  const detectorRef = useRef(null);
  const onScanRef = useRef(onScan);
  const onErrorRef = useRef(onError);

  const [isScanning, setIsScanning] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [captureNotice, setCaptureNotice] = useState('');
  const [lastCapturePreview, setLastCapturePreview] = useState('');
  const [cameras, setCameras] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');

  useEffect(() => {
    onScanRef.current = onScan;
    onErrorRef.current = onError;
  }, [onScan, onError]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
    setStartingCamera(false);
    setCapturing(false);
  }, []);

  const ensureDetector = () => {
    if (detectorRef.current !== null) return detectorRef.current;
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      try {
        detectorRef.current = new window.BarcodeDetector({ formats: ['qr_code'] });
        return detectorRef.current;
      } catch {
        detectorRef.current = undefined;
      }
    } else {
      detectorRef.current = undefined;
    }
    return undefined;
  };

  const handleDecoded = useCallback(
    (text) => {
      if (!text || scanLockRef.current) return;
      scanLockRef.current = true;
      setCaptureNotice('');
      setLastCapturePreview('');
      stopCamera();
      onScanRef.current?.(text);
    },
    [stopCamera]
  );

  const decodeSourceAllPasses = useCallback(async (source, sw, sh, capturePreviewOnFail = false) => {
    const detector = ensureDetector();
    if (detector) {
      try {
        const codes = await detector.detect(source);
        if (codes && codes.length > 0 && codes[0].rawValue) {
          return { decoded: codes[0].rawValue, previewUrl: '' };
        }
      } catch {
        // Fall through
      }
    }

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { decoded: null, previewUrl: '' };

    const c70w = Math.round(sw * 0.7);
    const c70h = Math.round(sh * 0.7);
    const c70x = Math.round((sw - c70w) / 2);
    const c70y = Math.round((sh - c70h) / 2);

    const c45w = Math.round(sw * 0.45);
    const c45h = Math.round(sh * 0.45);
    const c45x = Math.round((sw - c45w) / 2);
    const c45y = Math.round((sh - c45h) / 2);

    const tryBothEngines = (dw, dh) =>
      decodeCanvasWithJsQR(ctx, dw, dh) || decodeCanvasWithZXing(canvas);

    const passes = [
      // 1. Full native resolution
      () => {
        const { dw, dh } = drawCropped(ctx, canvas, source, 0, 0, sw, sh, 1280);
        return tryBothEngines(dw, dh);
      },
      // 2. Center 70% native resolution
      () => {
        const { dw, dh } = drawCropped(ctx, canvas, source, c70x, c70y, c70w, c70h, 960);
        return tryBothEngines(dw, dh);
      },
      // 3. Center 45% native resolution
      () => {
        const { dw, dh } = drawCropped(ctx, canvas, source, c45x, c45y, c45w, c45h, 800);
        return tryBothEngines(dw, dh);
      },
      // 4. Local adaptive threshold on center 70% (fixes bright phone screen in dark room)
      () => {
        const { dw, dh } = drawCropped(ctx, canvas, source, c70x, c70y, c70w, c70h, 800);
        applyLocalAdaptiveThreshold(ctx, dw, dh);
        return tryBothEngines(dw, dh);
      },
      // 5. Local adaptive threshold on full frame
      () => {
        const { dw, dh } = drawCropped(ctx, canvas, source, 0, 0, sw, sh, 900);
        applyLocalAdaptiveThreshold(ctx, dw, dh);
        return tryBothEngines(dw, dh);
      },
      // 6. Sharpened + local adaptive on center 70% (fixes slight webcam blur)
      () => {
        const { dw, dh } = drawCropped(ctx, canvas, source, c70x, c70y, c70w, c70h, 720);
        applySharpen(ctx, dw, dh);
        return tryBothEngines(dw, dh) || (applyLocalAdaptiveThreshold(ctx, dw, dh), tryBothEngines(dw, dh));
      },
      // 7. Mirrored full frame & center 70%
      () => {
        const { dw, dh } = drawCropped(ctx, canvas, source, 0, 0, sw, sh, 960, true);
        return tryBothEngines(dw, dh);
      },
      () => {
        const { dw, dh } = drawCropped(ctx, canvas, source, c70x, c70y, c70w, c70h, 800, true);
        applyLocalAdaptiveThreshold(ctx, dw, dh);
        return tryBothEngines(dw, dh);
      },
    ];

    for (const runPass of passes) {
      const decoded = runPass();
      if (decoded) return { decoded, previewUrl: '' };
    }

    let previewUrl = '';
    if (capturePreviewOnFail) {
      drawCropped(ctx, canvas, source, 0, 0, sw, sh, 480);
      previewUrl = canvas.toDataURL('image/jpeg', 0.75);
    }
    return { decoded: null, previewUrl };
  }, []);

  const scanFrame = useCallback(async () => {
    if (scanLockRef.current || !streamRef.current || !videoRef.current) return;

    const video = videoRef.current;
    const now = performance.now();

    if (
      video.readyState >= 2 &&
      video.videoWidth > 0 &&
      video.videoHeight > 0 &&
      now - lastScanTimeRef.current >= SCAN_INTERVAL_MS
    ) {
      lastScanTimeRef.current = now;
      const vw = video.videoWidth;
      const vh = video.videoHeight;

      const detector = ensureDetector();
      if (detector) {
        try {
          const codes = await detector.detect(video);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            handleDecoded(codes[0].rawValue);
            return;
          }
        } catch {
          // Fall through
        }
      }

      if (!canvasRef.current) {
        canvasRef.current = document.createElement('canvas');
      }
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      if (ctx) {
        const pass = passIndexRef.current % 5;
        passIndexRef.current += 1;

        const c70w = Math.round(vw * 0.7);
        const c70h = Math.round(vh * 0.7);
        const c70x = Math.round((vw - c70w) / 2);
        const c70y = Math.round((vh - c70h) / 2);

        let decoded;
        if (pass === 0) {
          const { dw, dh } = drawCropped(ctx, canvas, video, 0, 0, vw, vh, 960);
          decoded = decodeCanvasWithJsQR(ctx, dw, dh);
        } else if (pass === 1) {
          const { dw, dh } = drawCropped(ctx, canvas, video, c70x, c70y, c70w, c70h, 800);
          decoded = decodeCanvasWithJsQR(ctx, dw, dh);
        } else if (pass === 2) {
          const { dw, dh } = drawCropped(ctx, canvas, video, c70x, c70y, c70w, c70h, 720);
          applyLocalAdaptiveThreshold(ctx, dw, dh);
          decoded = decodeCanvasWithJsQR(ctx, dw, dh);
        } else if (pass === 3) {
          drawCropped(ctx, canvas, video, c70x, c70y, c70w, c70h, 720);
          decoded = decodeCanvasWithZXing(canvas);
        } else {
          const { dw, dh } = drawCropped(ctx, canvas, video, 0, 0, vw, vh, 720, true);
          decoded = decodeCanvasWithJsQR(ctx, dw, dh) || decodeCanvasWithZXing(canvas);
        }

        if (decoded) {
          handleDecoded(decoded);
          return;
        }
      }
    }

    if (!scanLockRef.current && streamRef.current) {
      rafRef.current = requestAnimationFrame(scanFrame);
    }
  }, [handleDecoded]);

  const handleCaptureAndScan = async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth) {
      setCaptureNotice('Camera feed is still warming up. Wait a second and try again.');
      return;
    }

    setCapturing(true);
    setCaptureNotice('');
    setLastCapturePreview('');
    onErrorRef.current?.('');

    try {
      const { decoded, previewUrl } = await decodeSourceAllPasses(
        video,
        video.videoWidth,
        video.videoHeight,
        true
      );
      if (decoded) {
        handleDecoded(decoded);
      } else {
        setLastCapturePreview(previewUrl);
        setCaptureNotice(
          'Captured frame could not decode QR. Check the captured photo below — reduce screen brightness/glare or hold QR ~30 cm from camera.'
        );
      }
    } finally {
      setCapturing(false);
    }
  };

  const startCamera = useCallback(
    async (overrideDeviceId) => {
      stopCamera();
      scanLockRef.current = false;
      setCaptureNotice('');
      setLastCapturePreview('');
      setStartingCamera(true);
      onErrorRef.current?.('');

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera API is not supported in this browser.');
        }

        const deviceIdToUse = overrideDeviceId ?? selectedDeviceId;
        const baseConstraints = deviceIdToUse
          ? { deviceId: { exact: deviceIdToUse }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } };

        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: baseConstraints,
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: deviceIdToUse ? { deviceId: { exact: deviceIdToUse } } : true,
            audio: false,
          });
        }

        streamRef.current = stream;

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack?.getCapabilities && videoTrack?.applyConstraints) {
          try {
            const caps = videoTrack.getCapabilities();
            if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
              await videoTrack.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
            }
          } catch {
            // Ignore unsupported focus constraints
          }
        }

        if (navigator.mediaDevices.enumerateDevices) {
          try {
            const allDevices = await navigator.mediaDevices.enumerateDevices();
            const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
            setCameras(videoInputs);
            const activeId = videoTrack?.getSettings?.()?.deviceId;
            if (activeId) setSelectedDeviceId(activeId);
          } catch {
            // Ignore device enumeration errors
          }
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setIsScanning(true);
        setStartingCamera(false);
        rafRef.current = requestAnimationFrame(scanFrame);
      } catch (err) {
        stopCamera();
        onErrorRef.current?.(
          err?.message && err.name !== 'NotAllowedError'
            ? `Unable to access camera (${err.message}). Upload a QR image or enter manually.`
            : 'Unable to access camera. Check browser permissions, upload a QR image, or enter manually.'
        );
      }
    },
    [scanFrame, selectedDeviceId, stopCamera]
  );

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onErrorRef.current?.('');
    setCaptureNotice('');
    setLastCapturePreview('');
    stopCamera();

    try {
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await new Promise((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = objectUrl;
        });

        const { decoded } = await decodeSourceAllPasses(img, img.width, img.height);
        if (decoded) {
          onScanRef.current?.(decoded);
          return;
        }
        onErrorRef.current?.('Could not detect a valid QR code in that image.');
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      onErrorRef.current?.('Failed to read the uploaded QR image.');
    }
  };

  useImperativeHandle(
    ref,
    () => ({
      startCamera,
      stopCamera,
    }),
    [startCamera, stopCamera]
  );

  useEffect(() => {
    let active = true;
    if (autoStart) {
      Promise.resolve().then(() => {
        if (active) startCamera();
      });
    }
    return () => {
      active = false;
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  return (
    <div className="space-y-3">
      <div
        className={`w-full rounded-2xl overflow-hidden bg-[#0b2113] border border-[#dce4d3] ${minHeightClass} flex items-center justify-center relative`}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`w-full h-full max-h-[340px] object-cover ${isScanning ? 'block' : 'hidden'}`}
        />

        {isScanning && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
            <div className="relative w-48 h-48 sm:w-52 sm:h-52">
              <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-[#a8e86b] rounded-tl-xl" />
              <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-[#a8e86b] rounded-tr-xl" />
              <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-[#a8e86b] rounded-bl-xl" />
              <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-[#a8e86b] rounded-br-xl" />
            </div>
            <span className="mt-3 px-2.5 py-0.5 rounded-full bg-black/55 text-[#a8e86b] text-[10px] font-bold tracking-wide">
              Auto-scanning live • or tap Capture &amp; Scan
            </span>
          </div>
        )}

        {!isScanning && (
          <div className="flex flex-col items-center justify-center text-center p-6">
            <IconQR className="w-12 h-12 text-[#a8e86b] mb-2" />
            <p className="text-xs text-[#c7d8cb]">
              {startingCamera ? 'Starting camera...' : idleHint}
            </p>
          </div>
        )}
      </div>

      {captureNotice && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
          {lastCapturePreview && (
            <img
              src={lastCapturePreview}
              alt="Captured frame"
              className="w-20 h-14 object-cover rounded-lg border border-amber-300 shrink-0"
            />
          )}
          <p className="text-[11px] font-semibold text-amber-800">{captureNotice}</p>
        </div>
      )}

      {cameras.length > 1 && (
        <select
          value={selectedDeviceId}
          onChange={(e) => {
            const nextId = e.target.value;
            setSelectedDeviceId(nextId);
            if (isScanning) startCamera(nextId);
          }}
          className="w-full px-3 py-2 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs font-semibold text-[#111c14]"
        >
          {cameras.map((cam, idx) => (
            <option key={cam.deviceId || idx} value={cam.deviceId}>
              {cam.label || `Camera ${idx + 1}`}
            </option>
          ))}
        </select>
      )}

      <div className="flex flex-col sm:flex-row gap-2.5">
        {!isScanning ? (
          <button
            type="button"
            disabled={startingCamera}
            onClick={() => startCamera()}
            className="flex-1 py-3 rounded-xl bg-[#0b2113] hover:bg-[#143520] text-white text-xs font-bold transition-colors disabled:opacity-60"
          >
            {startingCamera ? 'Starting Camera...' : startButtonLabel}
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={capturing}
              onClick={handleCaptureAndScan}
              className="flex-1 py-3 rounded-xl bg-[#286313] hover:bg-[#1e4d0e] text-white text-xs font-extrabold shadow-sm transition-colors disabled:opacity-60"
            >
              {capturing ? 'Scanning Capture...' : `📸 ${captureButtonLabel}`}
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="px-4 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors shrink-0"
            >
              Stop
            </button>
          </>
        )}

        <label className="px-4 py-3 rounded-xl bg-[#edf6df] hover:bg-[#dff0c8] text-[#286313] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
          <IconUpload className="w-4 h-4" />
          <span>{uploadButtonLabel}</span>
          <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
        </label>
      </div>
    </div>
  );
});

FastQRScanner.displayName = 'FastQRScanner';

export default FastQRScanner;
