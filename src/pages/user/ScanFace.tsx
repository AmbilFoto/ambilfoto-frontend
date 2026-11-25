import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ScanFace as ScanFaceIcon } from "lucide-react";
import { BiometricLivenessScan } from "@/components/camera/BiometricLivenessScan";
import { useToast } from "@/hooks/use-toast";
import { BiometricCompleteResponse } from "@/services/api/ai.service";

const ScanFace = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleComplete = (result: BiometricCompleteResponse) => {
    const photoCount = result.matched_photos;
    toast({
      title: photoCount > 0 ? "Foto ditemukan!" : "Wajah terverifikasi",
      description:
        photoCount > 0
          ? `Kami menemukan ${photoCount} foto Anda`
          : "Belum ada foto yang cocok. Foto baru akan dicocokkan otomatis.",
    });
    sessionStorage.setItem("auto_match_photos", "true");
    sessionStorage.setItem("auto_match_source", "biometric_liveness");
    navigate("/user/photos", { state: { autoMatch: true } });
  };

  return (
    <div className="relative min-h-[100svh] bg-slate-950">
      {/* Floating controls on top of the full-screen camera */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-4">
        <Link
          to="/user/dashboard"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-2 text-[13px] font-medium text-white backdrop-blur transition-colors hover:bg-black/60"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-2 text-[13px] font-medium text-white backdrop-blur">
          <ScanFaceIcon className="h-4 w-4" />
          Pindai wajah
        </span>
      </div>

      <BiometricLivenessScan onComplete={handleComplete} immersive />
    </div>
  );
};

export default ScanFace;
