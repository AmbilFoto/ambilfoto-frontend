/** Shared camera helpers so every face feature reports permissions the same way. */

export const CAMERA_UNSUPPORTED_MESSAGE =
  "Browser ini tidak mendukung akses kamera. Gunakan browser terbaru dan buka halaman melalui HTTPS atau localhost.";

export const CAMERA_INSECURE_MESSAGE =
  "Kamera hanya bisa diakses melalui HTTPS atau localhost. Periksa alamat halaman lalu coba lagi.";

export function isCameraSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    (typeof window === "undefined" || window.isSecureContext !== false)
  );
}

export function getCameraErrorMessage(error: unknown): string {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return CAMERA_UNSUPPORTED_MESSAGE;
  }
  if (typeof window !== "undefined" && window.isSecureContext === false) {
    return CAMERA_INSECURE_MESSAGE;
  }

  const name = error instanceof DOMException ? error.name : "";

  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "Izin kamera ditolak. Aktifkan izin kamera untuk situs ini di pengaturan browser, lalu coba lagi.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "Kamera tidak ditemukan. Pastikan perangkat memiliki kamera yang aktif.";
    case "NotReadableError":
    case "TrackStartError":
      return "Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut, lalu coba lagi.";
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return "Kamera tidak mendukung pengaturan yang diminta. Coba perangkat atau browser lain.";
    case "AbortError":
      return "Akses kamera dibatalkan. Silakan coba lagi.";
    case "NotSupportedError":
      return CAMERA_UNSUPPORTED_MESSAGE;
    default:
      break;
  }

  if (error instanceof Error && error.message) return error.message;
  return "Tidak dapat mengakses kamera. Periksa izin kamera dan coba lagi.";
}

export async function requestCameraStream(
  facingMode: "user" | "environment" = "user",
): Promise<MediaStream> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new DOMException(CAMERA_UNSUPPORTED_MESSAGE, "NotSupportedError");
  }
  if (typeof window !== "undefined" && window.isSecureContext === false) {
    throw new DOMException(CAMERA_INSECURE_MESSAGE, "SecurityError");
  }

  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode,
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
  });
}
