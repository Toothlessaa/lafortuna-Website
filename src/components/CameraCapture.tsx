import { useEffect, useRef, useState } from 'react';

type CameraCaptureProps = {
  onCapture: (file: File) => void;
  onClose: () => void;
};

type Mode = 'live' | 'captured';

export default function CameraCapture({ onCapture, onClose }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [mode, setMode] = useState<Mode>('live');
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  async function startCamera(facing: 'environment' | 'user') {
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setError('');
    } catch {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setError('');
      } catch {
        setError('Camera access denied or not available. Use Upload instead.');
      }
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  useEffect(() => {
    void startCamera(facingMode);
    return () => stopCamera();
  }, [facingMode]);

  function capture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(video, 0, 0);

    stopCamera();

    canvas.toBlob((blob) => {
      if (blob) {
        setCapturedBlob(blob);
        setMode('captured');
      }
    }, 'image/jpeg', 0.92);
  }

  function retake() {
    setCapturedBlob(null);
    setMode('live');
    void startCamera(facingMode);
  }

  function flipCamera() {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
    setMode('live');
  }

  function confirm() {
    if (!capturedBlob) return;
    const file = new File([capturedBlob], `or-capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
    stopCamera();
    onCapture(file);
  }

  useEffect(() => {
    if (mode === 'live') {
      void startCamera(facingMode);
    }
  }, [mode, facingMode]);

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/70 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="camera-title">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6">
        <h2 id="camera-title" className="font-serif text-xl font-bold text-slate-950">Take Photo</h2>

        {error ? (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm font-bold text-red-800">{error}</p>
            <button type="button" onClick={onClose} className="btn-secondary mt-4">Close</button>
          </div>
        ) : (
          <>
            <div className="relative mt-4 overflow-hidden rounded-2xl bg-black">
              {mode === 'live' ? (
                <video ref={videoRef} autoPlay playsInline className="w-full aspect-[4/3] object-cover" />
              ) : capturedBlob ? (
                <img src={URL.createObjectURL(capturedBlob)} alt="Captured" className="w-full aspect-[4/3] object-contain bg-black" />
              ) : null}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              {mode === 'live' ? (
                <>
                  <button type="button" onClick={capture} className="inline-flex min-h-12 min-w-[120px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors duration-200 hover:bg-emerald-800">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M3 9a2 2 0 0 1 2-2h.93a2 2 0 0 0 1.664-.89l.812-1.22A2 2 0 0 1 10.07 4h3.86a2 2 0 0 1 1.664.89l.812 1.22A2 2 0 0 0 18.07 7H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z" strokeLinecap="round" strokeLinejoin="round"/><circle cx="12" cy="13" r="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    Capture
                  </button>
                  <button type="button" onClick={flipCamera} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition-colors duration-200 hover:bg-slate-50" title="Flip camera">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    Flip
                  </button>
                  <button type="button" onClick={onClose} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition-colors duration-200 hover:bg-slate-50">
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={retake} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition-colors duration-200 hover:bg-slate-50">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    Retake
                  </button>
                  <button type="button" onClick={confirm} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors duration-200 hover:bg-emerald-800">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4"><path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    Use Photo
                  </button>
                  <button type="button" onClick={onClose} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition-colors duration-200 hover:bg-slate-50">
                    Cancel
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
