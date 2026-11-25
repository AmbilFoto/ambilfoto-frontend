import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, ArrowLeft } from "lucide-react";
import { FaceCamera } from "@/components/camera/FaceCamera";
import { useAuth } from "@/contexts/AuthContext";

const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";

const FaceLogin = () => {
  const [isProcessing, setIsProcessing] = useState(false);

  // ============================
  // TURNSTILE STATE
  // ============================
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReady, setTurnstileReady] = useState(false);
  const [turnstileWidgetId, setTurnstileWidgetId] = useState<string | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);

  const { loginWithFace, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // ============================
  // Redirect jika sudah login
  // ============================
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/user/photos");
    }
  }, [isAuthenticated, navigate]);

  // ============================
  // Load Turnstile Script
  // ============================
  useEffect(() => {
    if (document.getElementById("cf-turnstile-script")) {
      if ((window as any).turnstile) {
        setTurnstileReady(true);
      }
      return;
    }

    const script = document.createElement("script");
    script.id = "cf-turnstile-script";
    script.src =
 "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => setTurnstileReady(true);
    document.head.appendChild(script);

    return () => {
      if (turnstileWidgetIdRef.current && (window as any).turnstile) {
        (window as any).turnstile.remove(turnstileWidgetIdRef.current);
      }
    };
  }, []);

  // ============================
  // Render Turnstile
  // ============================
  useEffect(() => {
    if (!turnstileReady || !turnstileRef.current) return;
    if (turnstileWidgetId) return;

    const widgetId = (window as any).turnstile.render(turnstileRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      theme: "light",
      language: "id",
      callback: (token: string) => {
        setTurnstileToken(token);
      },
 "expired-callback": () => {
        setTurnstileToken(null);
      },
 "error-callback": () => {
        setTurnstileToken(null);
      },
    });

    turnstileWidgetIdRef.current = widgetId;
    setTurnstileWidgetId(widgetId);
  }, [turnstileReady]);

  // ============================
  // Reset Turnstile
  // ============================
  const resetTurnstile = () => {
    if (turnstileWidgetId && (window as any).turnstile) {
      (window as any).turnstile.reset(turnstileWidgetId);
    }
    setTurnstileToken(null);
  };

  // ============================
  // Handle Face Capture
  // ============================
  const handleCapture = async (imageData: string) => {
    if (!turnstileToken) return;

    setIsProcessing(true);

    try {
      const result = await loginWithFace(imageData, turnstileToken);

      sessionStorage.setItem("auto_match_photos", "true");
      sessionStorage.setItem("auto_match_source", "face_login");

      const role =
        (result as any)?.user?.role || (result as any)?.role;

      if (role === "photographer") {
        navigate("/photographer/dashboard");
      } else {
        navigate("/user/photos", { state: { autoMatch: true } });
      }
    } catch (error) {
      resetTurnstile(); // token hanya bisa dipakai sekali
      setIsProcessing(false);
    }
  };

  return (
    <div className="relative min-h-[100svh] bg-slate-950">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-4">
        <Link
          to="/login"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-2 text-[13px] font-medium text-white backdrop-blur transition-colors hover:bg-black/60"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-2 text-[13px] font-medium text-white backdrop-blur">
          Masuk dengan wajah
        </span>
      </div>

      <FaceCamera
        immersive
        mode="scan"
        onCapture={handleCapture}
        isProcessing={isProcessing}
        disabled={!turnstileToken}
      >
        <div className="space-y-1.5">
          <div className="flex min-h-[76px] items-center justify-center rounded-xl bg-white px-2 py-1.5">
            <div ref={turnstileRef} />
            {!turnstileReady && (
              <span className="flex items-center gap-2 px-3 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memuat verifikasi keamanan...
              </span>
            )}
          </div>
          <p className="text-[11px] text-white/60">
            {turnstileToken
              ? "Verifikasi keamanan selesai. Ambil foto untuk masuk."
              : "Selesaikan verifikasi keamanan di atas untuk melanjutkan."}
          </p>
        </div>
      </FaceCamera>
    </div>
  );
};

export default FaceLogin;