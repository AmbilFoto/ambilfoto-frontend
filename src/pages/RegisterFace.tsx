import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { BiometricLivenessScan } from "@/components/camera/BiometricLivenessScan";
import { BiometricCompleteResponse } from "@/services/api/ai.service";
import { useToast } from "@/hooks/use-toast";

const RegisterFace = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const userData = location.state as {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    role?: "user" | "photographer";
  };

  if (!userData) {
    navigate("/register");
    return null;
  }

  const handleComplete = (_result: BiometricCompleteResponse) => {
    // Flag ini dibaca oleh UserDashboard & PhotoGallery saat pertama mount
    sessionStorage.setItem("auto_match_photos", "true");
    sessionStorage.setItem("auto_match_source", "register");

    toast({
      title: "Wajah terdaftar",
      description: "Mencari foto-foto Anda sekarang...",
    });

    if (userData.role === "photographer") {
      navigate("/photographer/dashboard");
    } else {
      navigate("/user/photos", { state: { autoMatch: true } });
    }
  };

  const handleSkip = () => {
    toast({
      title: "Info",
      description: "Anda dapat mendaftarkan wajah nanti di pengaturan profil.",
    });

    if (userData.role === "photographer") {
      navigate("/photographer/dashboard");
    } else {
      navigate("/user/dashboard");
    }
  };

  return (
    <div className="relative min-h-[100svh] bg-slate-950">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-4">
        <Link
          to="/register"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-2 text-[13px] font-medium text-white backdrop-blur transition-colors hover:bg-black/60"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Link>
        <button
          type="button"
          onClick={handleSkip}
          className="pointer-events-auto inline-flex items-center rounded-full bg-white/10 px-3 py-2 text-[13px] font-medium text-white/80 backdrop-blur transition-colors hover:bg-white/20 hover:text-white"
        >
          Lewati
        </button>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex justify-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-[11px] font-medium text-white/75 backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          Langkah 2 dari 3 · Daftarkan wajah
        </span>
      </div>

      <BiometricLivenessScan immersive onComplete={handleComplete} />
    </div>
  );
};

export default RegisterFace;
