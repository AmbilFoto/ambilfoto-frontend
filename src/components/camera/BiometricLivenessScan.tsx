import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getCameraErrorMessage, requestCameraStream } from "@/lib/camera";
import { aiService, BiometricCompleteResponse } from "@/services/api/ai.service";

interface BiometricLivenessScanProps {
  onComplete: (result: BiometricCompleteResponse) => void;
  isProcessing?: boolean;
  /** Render the camera full-bleed behind the page with floating controls. */
  immersive?: boolean;
}

// Jeda antar frame yang dikirim ke server (tiap frame = 1 percobaan di backend)
const FRAME_INTERVAL_MS = 1000;
// Jeda setelah gerakan berganti, supaya user sempat menoleh
const CHALLENGE_SETTLE_MS = 1500;
// Jeda awal sebelum frame pertama dikirim
const INITIAL_DELAY_MS = 800;
// Set true jika arah kiri/kanan terbalik di backend (frame dikirim ter-mirror seperti preview)
const MIRROR_FRAME = false;

const challengeInstructions: Record<string, string> = {
  CENTER: "Lihat lurus ke kamera",
  LEFT: "Tolehkan kepala ke kiri",
  RIGHT: "Tolehkan kepala ke kanan",
  UP: "Angkat dagu dan lihat ke atas",
  DOWN: "Tundukkan kepala ke bawah",
};

function errorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { error?: string } } }).response;
    if (response?.data?.error) return response.data.error;
  }
  return error instanceof Error ? error.message : "Gagal menjalankan verifikasi biometrik";
}

export function BiometricLivenessScan({
  onComplete,
  isProcessing = false,
  immersive = false,
}: BiometricLivenessScanProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionIdRef = useRef("");
  const challengeRef = useRef("");
  const activeRef = useRef(false);
  const frameBusyRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [challenge, setChallenge] = useState("");
  const [instruction, setInstruction] = useState("Mulai verifikasi untuk membuka kamera");
  const [error, setError] = useState("");

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopCamera = () => {
    activeRef.current = false;
    clearTimer();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      activeRef.current = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const handleStreamEnded = () => {
    activeRef.current = false;
    clearTimer();
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsScanning(false);
    setInstruction("Kamera berhenti");
    setError("Kamera terputus. Periksa perangkat atau izin kamera, lalu mulai ulang.");
  };

  const scheduleNext = (delay: number) => {
    if (!activeRef.current) return;
    clearTimer();
    timerRef.current = window.setTimeout(captureFrame, delay);
  };

  const captureFrame = async () => {
    if (!activeRef.current || frameBusyRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (
      !video ||
      !canvas ||
      video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
      !video.videoWidth
    ) {
      scheduleNext(250);
      return;
    }

    frameBusyRef.current = true;
    let nextDelay = FRAME_INTERVAL_MS;
    try {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Kamera tidak dapat diproses");

      context.save();
      if (MIRROR_FRAME) {
        context.translate(canvas.width, 0);
        context.scale(-1, 1);
      }
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      context.restore();

      const result = await aiService.submitBiometricFrame(
        sessionIdRef.current,
        challengeRef.current,
        canvas.toDataURL("image/jpeg", 0.82),
      );
      if (!activeRef.current) return;

      if (result.message) setInstruction(result.message);

      if (result.done) {
        activeRef.current = false;
        clearTimer();
        setInstruction("Menyimpan hasil verifikasi dan mencari foto...");
        const complete = await aiService.completeBiometric(sessionIdRef.current);
        stopCamera();
        onComplete(complete);
        return;
      }

      if (result.matched && result.next_challenge) {
        challengeRef.current = result.next_challenge;
        setChallenge(result.next_challenge);
        setInstruction(challengeInstructions[result.next_challenge] || "Ikuti petunjuk di layar");
        // Beri waktu user menoleh sebelum frame berikutnya dihitung
        nextDelay = CHALLENGE_SETTLE_MS;
      } else if (result.attempts_remaining === 0) {
        stopCamera();
        setError("Batas percobaan untuk gerakan ini tercapai. Silakan mulai ulang.");
        return;
      }
    } catch (scanError) {
      stopCamera();
      setError(errorMessage(scanError));
      return;
    } finally {
      frameBusyRef.current = false;
    }

    scheduleNext(nextDelay);
  };

  const startScan = async () => {
    setError("");
    setInstruction("Meminta akses kamera...");
    try {
      const stream = await requestCameraStream();
      streamRef.current = stream;
      stream
        .getVideoTracks()
        .forEach((track) => track.addEventListener("ended", handleStreamEnded, { once: true }));

      if (!videoRef.current) throw new Error("Kamera tidak tersedia");
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      const session = await aiService.startBiometric();
      if (!session.session_id || !session.challenge?.length) {
        throw new Error("AI tidak mengembalikan sesi biometric yang valid");
      }
      sessionIdRef.current = session.session_id;
      challengeRef.current = session.challenge[0];
      setChallenge(session.challenge[0]);
      setInstruction(challengeInstructions[session.challenge[0]] || "Ikuti petunjuk di layar");
      activeRef.current = true;
      setIsScanning(true);
      timerRef.current = window.setTimeout(captureFrame, INITIAL_DELAY_MS);
    } catch (scanError) {
      stopCamera();
      setError(getCameraErrorMessage(scanError));
      setInstruction("Mulai verifikasi untuk membuka kamera");
    }
  };

  const actionButton = (dark: boolean) => {
    const shared = dark ? "w-full bg-white text-slate-900 hover:bg-slate-100" : "w-full";
    if (isScanning) {
      return (
        <Button
          type="button"
          variant="outline"
          className={cn(
            "w-full",
            dark && "border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white",
          )}
          onClick={stopCamera}
        >
          Batalkan scan
        </Button>
      );
    }
    return (
      <Button type="button" className={shared} onClick={startScan} disabled={isProcessing}>
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Memproses...
          </>
        ) : error ? (
          <>
            <RotateCcw className="mr-2 h-4 w-4" />
            Ulangi verifikasi
          </>
        ) : (
          <>
            <Camera className="mr-2 h-4 w-4" />
            Mulai scan biometric
          </>
        )}
      </Button>
    );
  };

  const note = (
    <p
      className={cn(
        "leading-relaxed",
        immersive ? "text-center text-[11px] text-white/50" : "text-center text-xs text-muted-foreground",
      )}
    >
      {immersive
        ? "Cahaya cukup, lepas kacamata, dan ikuti gerakan yang diminta. Frame kamera tidak disimpan sebagai foto."
        : "Ikuti gerakan wajah yang diminta. Frame kamera dipakai sementara untuk liveness dan tidak disimpan sebagai foto."}
    </p>
  );

  return (
    <div
      className={
        immersive
          ? "relative min-h-[100svh] w-full overflow-hidden bg-slate-950"
          : "space-y-4"
      }
    >
      <div
        className={
          immersive
            ? "absolute inset-0"
            : "relative aspect-[4/3] overflow-hidden rounded-xl bg-black"
        }
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-cover [transform:scaleX(-1)]"
        />
        <canvas ref={canvasRef} className="hidden" />

        {!isScanning && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15">
              <Camera className="h-6 w-6 text-white/80" />
            </div>
            <p className="max-w-xs text-sm text-white/70">
              {error
                ? "Kamera belum aktif. Ikuti petunjuk di bawah untuk mencoba lagi."
                : "Kamera akan aktif setelah Anda memulai verifikasi."}
            </p>
          </div>
        )}

        {isScanning && (
          <>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/60 via-transparent to-slate-950/85" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-[62vh] max-h-[440px] w-[70vw] max-w-[320px] rounded-[50%] border-2 border-emerald-400/90" />
            </div>
          </>
        )}

        {!immersive && (
          <div className="absolute bottom-4 left-3 right-3 rounded-full bg-black/65 px-4 py-2 text-center text-sm font-medium text-white">
            {instruction}
          </div>
        )}

        {!immersive && challenge && isScanning && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-3 py-1 text-xs text-white">
            Gerakan: {challenge}
          </div>
        )}
      </div>

      {immersive ? (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-4 pb-6 pt-20">
          <div className="mx-auto w-full max-w-md space-y-3 text-center">
            <p className="text-sm font-medium text-white">{instruction}</p>
            {error && (
              <p role="alert" className="text-sm text-rose-300">
                {error}
              </p>
            )}
            {actionButton(true)}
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
          {actionButton(false)}
          {note}
        </div>
      )}
    </div>
  );
}
