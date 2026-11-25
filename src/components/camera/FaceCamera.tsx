import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Loader2, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getCameraErrorMessage, requestCameraStream } from "@/lib/camera";

interface FaceCameraProps {
  onCapture: (imageData: string) => void;
  mode?: "scan" | "register";
  className?: string;
  isProcessing?: boolean;
  /** Camera fills the viewport with floating controls. The user starts it explicitly. */
  immersive?: boolean;
  /** Disable capture, e.g. while a security token is still missing. */
  disabled?: boolean;
  /** Extra content rendered in the control panel (e.g. Turnstile). */
  children?: React.ReactNode;
}

type CameraStatus = "idle" | "starting" | "ready" | "error";

const noteText = (mode: "scan" | "register") =>
  mode === "scan"
    ? "Posisikan wajah di dalam bingkai. Foto hanya dipakai untuk memverifikasi identitas Anda."
    : "Ambil foto wajah yang jelas untuk didaftarkan sebagai biometrik.";

export const FaceCamera = ({
  onCapture,
  mode = "scan",
  className = "",
  isProcessing = false,
  immersive = false,
  disabled = false,
  children,
}: FaceCameraProps) => {
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState("");
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mountedRef = useRef(true);

  const handleStreamEnded = useCallback(() => {
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setError("Kamera terputus. Periksa perangkat atau izin kamera, lalu coba lagi.");
    setStatus("error");
  }, []);

  const startCamera = useCallback(async () => {
    // Buang stream lama (mis. setelah izin dicabut) sebelum meminta yang baru.
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setError("");
    setStatus("starting");
    try {
      const stream = await requestCameraStream();
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      stream
        .getVideoTracks()
        .forEach((track) => track.addEventListener("ended", handleStreamEnded, { once: true }));
      setStatus("ready");
    } catch (err) {
      setError(getCameraErrorMessage(err));
      setStatus("error");
    }
  }, [handleStreamEnded]);

  useEffect(() => {
    mountedRef.current = true;
    if (!immersive) void startCamera();
    return () => {
      mountedRef.current = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [immersive, startCamera]);

  const captureImage = () => {
    if (isProcessing || disabled) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) {
      setError("Kamera belum siap. Tunggu sebentar lalu coba lagi.");
      return;
    }

    setIsCapturing(true);
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Kamera tidak dapat diproses di browser ini.");
      setIsCapturing(false);
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    onCapture(canvas.toDataURL("image/jpeg", 0.9));
    window.setTimeout(() => setIsCapturing(false), 450);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    const reader = new FileReader();
    reader.onload = (e) => {
      const imageData = e.target?.result as string;
      if (imageData) onCapture(imageData);
    };
    reader.onerror = () => setError("Gagal membaca file. Coba pilih foto lain.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const uploadInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept="image/*"
      onChange={handleFileUpload}
      className="hidden"
    />
  );

  const actionButton = (dark: boolean) => {
    const shared = dark ? "w-full bg-white text-slate-900 hover:bg-slate-100" : "w-full";
    if (status === "starting") {
      return (
        <Button type="button" className={shared} disabled>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Menyiapkan kamera...
        </Button>
      );
    }
    if (status === "error") {
      return (
        <Button type="button" className={shared} onClick={startCamera}>
          <RotateCcw className="mr-2 h-4 w-4" />
          Coba aktifkan kamera
        </Button>
      );
    }
    if (status === "idle") {
      return (
        <Button type="button" className={shared} onClick={startCamera}>
          <Camera className="mr-2 h-4 w-4" />
          Aktifkan kamera
        </Button>
      );
    }
    return (
      <Button
        type="button"
        className={shared}
        onClick={captureImage}
        disabled={isProcessing || disabled || isCapturing}
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Memproses...
          </>
        ) : isCapturing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Mengambil foto...
          </>
        ) : (
          <>
            <Camera className="mr-2 h-4 w-4" />
            Ambil foto
          </>
        )}
      </Button>
    );
  };

  const uploadButton = (dark: boolean) => (
    <Button
      type="button"
      variant="outline"
      onClick={() => fileInputRef.current?.click()}
      className={cn(
        dark && "border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white",
      )}
      aria-label="Unggah foto wajah"
    >
      <Upload className="h-4 w-4" />
    </Button>
  );

  const note = (
    <p
      className={cn(
        "text-[11px] leading-relaxed",
        immersive ? "text-center text-white/50" : "text-center text-xs text-muted-foreground",
      )}
    >
      {noteText(mode)}
    </p>
  );

  const idlePrompt = (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15">
        <Camera className="h-6 w-6 text-white/80" />
      </div>
      <p className="max-w-xs text-sm text-white/70">
        {status === "starting"
          ? "Menyiapkan kamera..."
          : status === "error"
            ? "Kamera belum aktif. Ikuti petunjuk di bawah untuk mencoba lagi."
            : "Kamera akan aktif setelah Anda menekan tombol di bawah."}
      </p>
    </div>
  );

  return (
    <div
      className={cn(
        immersive ? "relative min-h-[100svh] w-full overflow-hidden bg-slate-950" : "space-y-3",
        className,
      )}
    >
      <div
        className={
          immersive
            ? "absolute inset-0"
            : "relative aspect-square w-full overflow-hidden rounded-xl bg-black"
        }
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-cover [transform:scaleX(-1)]"
        />

        {status !== "ready" && idlePrompt}

        {status === "ready" && (
          <>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/40 via-transparent to-slate-950/60" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-[60vh] max-h-[420px] w-[70vw] max-w-[300px] rounded-[50%] border-2 border-white/60" />
            </div>
            {!immersive && (
              <div className="absolute left-1/2 top-4 -translate-x-1/2">
                <span className="inline-flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  Kamera aktif
                </span>
              </div>
            )}
          </>
        )}

        {isCapturing && <div className="pointer-events-none absolute inset-0 animate-pulse bg-white/70" />}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {immersive ? (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-4 pb-6 pt-16">
          <div className="mx-auto w-full max-w-md space-y-3 text-center">
            {children}
            {error && (
              <p role="alert" className="text-sm text-rose-300">
                {error}
              </p>
            )}
            <div className="flex items-center gap-2">
              <div className="flex-1">{actionButton(true)}</div>
              {uploadButton(true)}
            </div>
            {note}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex items-center gap-2">
            <div className="flex-1">{actionButton(false)}</div>
            {uploadButton(false)}
          </div>
          {note}
        </div>
      )}

      {uploadInput}
    </div>
  );
};
