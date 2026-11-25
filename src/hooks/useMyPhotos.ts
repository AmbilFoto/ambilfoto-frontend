import { useState, useEffect, useRef, useCallback } from "react";
import { userService, UserPhoto } from "@/services/api/user.service";

export type MatchState = "idle" | "searching" | "found" | "empty";

interface UseMyPhotosReturn {
  photos: UserPhoto[];
  loading: boolean;
  reloading: boolean;
  matchState: MatchState;
  newPhotosCount: number;
  showNewBanner: boolean;
  reloadPhotos: () => Promise<void>;
  dismissBanner: () => void;
}

const normalisePhoto = (photo: UserPhoto): UserPhoto => ({
  ...photo,
  event_photo_id: photo.event_photo_id || photo.photo_id,
  photo_id: photo.photo_id || photo.event_photo_id,
  type: photo.type || (photo.event_id ? "event" : "standalone"),
});

export function useMyPhotos(autoRefresh = false): UseMyPhotosReturn {
  const [photos, setPhotos] = useState<UserPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloading, setReloading] = useState(false);
  const [matchState, setMatchState] = useState<MatchState>("idle");
  const [newPhotosCount, setNewPhotosCount] = useState(0);
  const [showNewBanner, setShowNewBanner] = useState(false);

  const prevCountRef = useRef(0);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef(true);

  // ── Matches from biometric enrollment ─────────────────────────
  const fetchAllPhotos = useCallback(async (): Promise<UserPhoto[]> => {
    const response = await userService.getMyPhotos({ limit: 200 });
    if (!response.success) throw new Error(response.error || "Gagal memuat foto");
    return (response.data || []).map(normalisePhoto);
  }, []);

  // ── Step 1: Ambil cache dari DB (instant) ─────────────────────
  const loadCached = useCallback(async () => {
    try {
      const merged = await fetchAllPhotos();
      if (!isMountedRef.current) return;

      setPhotos(merged);
      prevCountRef.current = merged.length;

      // FIX #3: Jika tidak ada autoRefresh, langsung set state final
      // Jangan stuck di "searching" kalau tidak ada AI yang jalan
      if (!autoRefresh) {
        setMatchState(merged.length > 0 ? "found" : "empty");
      } else {
        // Kalau autoRefresh, set "searching" dulu — AI akan jalan setelah ini
        setMatchState(merged.length > 0 ? "found" : "searching");
      }
    } catch {
      if (isMountedRef.current) setMatchState("empty");
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  }, [fetchAllPhotos, autoRefresh]);

  // ── Step 2: Poll for matches saved by biometric enrollment or upload events ─
  const checkForNewPhotos = useCallback(async () => {
    try {
      const currentPhotos = await fetchAllPhotos();

      if (!isMountedRef.current) return;

      const currentCount = currentPhotos.length;

      if (currentCount > prevCountRef.current) {
        const diff = currentCount - prevCountRef.current;
        setNewPhotosCount(diff);
        setShowNewBanner(true);
        setPhotos(currentPhotos);
        prevCountRef.current = currentCount;
        setMatchState("found");
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
        return;
      }

    } catch {
      // Abaikan error polling
    }
  }, [fetchAllPhotos]);

  // ── Step 4: User klik banner → reload daftar ─────────────────
  const reloadPhotos = useCallback(async () => {
    if (!isMountedRef.current) return;
    setReloading(true);
    setShowNewBanner(false);
    setNewPhotosCount(0);

    try {
      const merged = await fetchAllPhotos();
      if (!isMountedRef.current) return;
      setPhotos(merged);
      prevCountRef.current = merged.length;
      setMatchState(merged.length > 0 ? "found" : "empty");
    } catch {
      // Biarkan foto lama tetap tampil
    } finally {
      if (isMountedRef.current) setReloading(false);
    }
  }, [fetchAllPhotos]);

  const dismissBanner = useCallback(() => {
    setShowNewBanner(false);
  }, []);

  // ── Mount ─────────────────────────────────────────────────────
  useEffect(() => {
    isMountedRef.current = true;

    // Step 1: Langsung tampilkan cache dari DB
    loadCached();

    // Step 2: Once per session, ask AI Service to reconcile uploads whose
    // event was missed. A user who enrolled once never needs to scan again.
    const lastRefresh = Number(sessionStorage.getItem("ai_match_refresh_at") || 0);
    if (Date.now() - lastRefresh > 5 * 60 * 1000) {
      sessionStorage.setItem("ai_match_refresh_at", String(Date.now()));
      userService.refreshAiMatches().catch(() => {});
    }

    // Step 3: Keep the gallery in sync while it is open. New matches appear
    // without a reload or a new face scan; polling pauses when the tab is hidden.
    const startPollingAfter = setTimeout(() => {
      if (!isMountedRef.current) return;
      pollingRef.current = setInterval(() => {
        if (!document.hidden) checkForNewPhotos();
      }, 15000);
    }, autoRefresh ? 5000 : 15000);

    const refreshWhenVisible = () => {
      if (!document.hidden && isMountedRef.current) checkForNewPhotos();
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      isMountedRef.current = false;
      clearTimeout(startPollingAfter);
      if (pollingRef.current) clearInterval(pollingRef.current);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [autoRefresh, checkForNewPhotos, loadCached]);

  return {
    photos,
    loading,
    reloading,
    matchState,
    newPhotosCount,
    showNewBanner,
    reloadPhotos,
    dismissBanner,
  };
}