import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Download,
  Search,
  Filter,
  Grid3x3,
  List,
  Camera,
  Eye,
  Heart,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  Loader2,
  RefreshCw,
  X,
  Bell,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { userService, UserPhoto } from "@/services/api/user.service";
import { PhotoCard } from "@/components/PhotoCard";
import { PhotoListItem } from "@/components/PhotoListItem";
import { PhotoDetailModal } from "@/components/PhotoDetailModal";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { PhotoPurchaseModal } from "@/components/PhotoPurchaseModal";
import { toast as sonnerToast } from "sonner";
import { buyerEscrowService } from "@/services/api/buyer.escrow.service";
import { useMyPhotos, MatchState } from "@/hooks/useMyPhotos";

type TabType = "temuan" | "favorite" | "koleksi";

// ─── Banner notifikasi foto baru (muncul saat polling menemukan penambahan) ──

const NewPhotosBanner = ({
  count,
  onReload,
  onDismiss,
}: {
  count: number;
  onReload: () => void;
  onDismiss: () => void;
}) => (
  <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 border-l-[3px] border-l-blue-600 bg-white px-4 py-3.5 animate-in slide-in-from-top-2 duration-300">
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50">
      <Bell className="h-[18px] w-[18px] text-blue-600" />
    </div>
    <div className="flex-1">
      <p className="text-[13px] font-semibold text-slate-900">
        {count} foto baru ditemukan
      </p>
      <p className="mt-0.5 text-xs text-slate-500">
        AI baru saja mencocokkan wajah Anda dengan foto terbaru
      </p>
    </div>
    <Button
      size="sm"
      onClick={onReload}
      className="shrink-0"
    >
      <RefreshCw className="h-3 w-3 mr-1.5" />
      Lihat sekarang
    </Button>
    <button
      onClick={onDismiss}
      className="shrink-0 text-slate-400 transition-colors hover:text-slate-700"
      aria-label="Tutup"
    >
      <X className="h-4 w-4" />
    </button>
  </div>
);

// ─── Banner status AI matching ────────────────────────────────────────────────

const AutoMatchBanner = ({
  state,
  count,
  source,
}: {
  state: MatchState;
  count: number;
  source: string;
}) => {
  if (state === "idle") return null;

  if (state === "searching") {
    return (
      <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 border-l-[3px] border-l-blue-600 bg-white px-4 py-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50">
          <Loader2 className="h-[18px] w-[18px] animate-spin text-blue-600" />
        </div>
        <div>
          <p className="text-[13px] font-semibold text-slate-900">
            {source === "register"
              ? "Mencari semua foto Anda dari event yang tersedia..."
              : "AI sedang mencocokkan wajah Anda di background..."}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Foto yang sudah ada ditampilkan di bawah. Foto baru akan muncul otomatis.
          </p>
        </div>
      </div>
    );
  }

  if (state === "found" && count > 0) {
    return (
      <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 border-l-[3px] border-l-emerald-500 bg-white px-4 py-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
          <CheckCircle2 className="h-[18px] w-[18px] text-emerald-600" />
        </div>
        <div className="flex-1">
          <p className="text-[13px] font-semibold text-slate-900">
            Ditemukan {count} foto yang cocok dengan wajah Anda
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Foto-foto ini diambil dari semua event yang ada di platform
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 border-l-[3px] border-l-amber-400 bg-white px-4 py-3.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50">
        <Camera className="h-[18px] w-[18px] text-amber-700" />
      </div>
      <div>
        <p className="text-[13px] font-semibold text-slate-900">
          Belum ada foto yang cocok ditemukan
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          Foto Anda akan muncul di sini saat fotografer mengunggah foto dari event yang Anda hadiri
        </p>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const PhotoGallery = () => {
  // ── Tab & UI state ──
  const [favoritePhotos, setFavoritePhotos] = useState<UserPhoto[]>([]);
  const [purchasedPhotos, setPurchasedPhotos] = useState<UserPhoto[]>([]);
  const [isLoadingFavorites, setIsLoadingFavorites] = useState(false);
  const [isLoadingPurchased, setIsLoadingPurchased] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("temuan");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedEvent, setSelectedEvent] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const [selectedPhoto, setSelectedPhoto] = useState<UserPhoto | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [photoToPurchase, setPhotoToPurchase] = useState<UserPhoto | null>(null);
  const [userPointBalance, setUserPointBalance] = useState(0);
  const [matchSource, setMatchSource] = useState<string>("manual");

  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // ── Deteksi apakah perlu auto-match (dari session register / navigation state) ──
  const shouldAutoMatch =
    sessionStorage.getItem("auto_match_photos") === "true" ||
    (location.state as any)?.autoMatch === true;

  // ── Hook utama: cache-first + background match + polling ──────
  const {
    photos, // foto dari cache DB (langsung tampil)
    loading, // loading awal
    reloading, // sedang reload setelah banner diklik
    matchState, // "idle" | "searching" | "found" | "empty"
    newPhotosCount, // jumlah foto baru terdeteksi polling
    showNewBanner, // tampilkan banner "X foto baru"
    reloadPhotos, // reload daftar foto
    dismissBanner, // tutup banner tanpa reload
  } = useMyPhotos(shouldAutoMatch);

  // ── Bersihkan sessionStorage setelah dipakai ──────────────────
  useEffect(() => {
    if (shouldAutoMatch) {
      const source = sessionStorage.getItem("auto_match_source") || "manual";
      setMatchSource(source);
      sessionStorage.removeItem("auto_match_photos");
      sessionStorage.removeItem("auto_match_source");
    }
  }, []);

  // ── Normalise helper ──────────────────────────────────────────
  const normalisePhoto = (photo: UserPhoto): UserPhoto => ({
    ...photo,
    event_photo_id: photo.event_photo_id || photo.photo_id,
    photo_id: photo.photo_id || photo.event_photo_id,
    type: photo.type || "event",
  });

  // ── Load favorites ────────────────────────────────────────────
  const loadFavoritePhotos = async () => {
    try {
      setIsLoadingFavorites(true);
      const response = await userService.getFavoritePhotos();
      setFavoritePhotos(
        response.success && response.data
          ? response.data.map(normalisePhoto)
          : []
      );
    } catch {
      setFavoritePhotos([]);
    } finally {
      setIsLoadingFavorites(false);
    }
  };

  // ── Load purchased ────────────────────────────────────────────
  const loadPurchasedPhotos = async () => {
    try {
      setIsLoadingPurchased(true);
      const response = await userService.getPurchasedPhotos();
      setPurchasedPhotos(
        response.success && response.data
          ? response.data.map(normalisePhoto)
          : []
      );
    } catch {
      setPurchasedPhotos([]);
    } finally {
      setIsLoadingPurchased(false);
    }
  };

  useEffect(() => {
    if (activeTab === "favorite" && favoritePhotos.length === 0) {
      loadFavoritePhotos();
    } else if (activeTab === "koleksi" && purchasedPhotos.length === 0) {
      loadPurchasedPhotos();
    }
  }, [activeTab]);

  // ── Derived data ──────────────────────────────────────────────
  const currentPhotos = useMemo(() => {
    switch (activeTab) {
      case "temuan": return photos.filter((p) => !p.is_purchased);
      case "favorite": return favoritePhotos;
      case "koleksi": return purchasedPhotos;
      default: return photos;
    }
  }, [activeTab, photos, favoritePhotos, purchasedPhotos]);

  const events = useMemo(() => {
    const uniqueEvents = new Set<string>();
    currentPhotos.forEach((p) => { if (p.event_name) uniqueEvents.add(p.event_name); });
    return [
      { value: "all", label: "Semua Acara" },
      ...Array.from(uniqueEvents).map((event) => ({
        value: event.toLowerCase().replace(/\s+/g, "-"),
        label: event,
      })),
    ];
  }, [currentPhotos]);

  const filteredPhotos = useMemo(() => {
    let result = [...currentPhotos];

    if (selectedEvent !== "all") {
      result = result.filter(
        (p) => p.event_name?.toLowerCase().replace(/\s+/g, "-") === selectedEvent
      );
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.event_name?.toLowerCase().includes(q) ||
          p.event_location?.toLowerCase().includes(q) ||
          p.filename?.toLowerCase().includes(q) ||
          p.photographer_name?.toLowerCase().includes(q) ||
          p.place_name?.toLowerCase().includes(q)
      );
    }

    switch (sortBy) {
      case "newest":
        result.sort(
          (a, b) =>
            new Date(b.event_date || b.match_date || 0).getTime() -
            new Date(a.event_date || a.match_date || 0).getTime()
        );
        break;
      case "oldest":
        result.sort(
          (a, b) =>
            new Date(a.event_date || a.match_date || 0).getTime() -
            new Date(b.event_date || b.match_date || 0).getTime()
        );
        break;
      case "match":
        result.sort((a, b) => (b.similarity || 0) - (a.similarity || 0));
        break;
      case "event":
        result.sort((a, b) =>
          (a.event_name || a.place_name || "").localeCompare(
            b.event_name || b.place_name || ""
          )
        );
        break;
    }

    return result;
  }, [currentPhotos, selectedEvent, searchQuery, sortBy]);

  // ── Handlers ──────────────────────────────────────────────────
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setSelectedEvent("all");
    setSearchQuery("");
  };

  const handleToggleFavorite = async (photo: UserPhoto) => {
    try {
      const photoId = photo.event_photo_id || photo.photo_id;
      if (!photoId) { sonnerToast.error("ID foto tidak valid"); return; }

      const isStandalone = photo.type === "standalone";

      if (photo.is_favorited) {
        isStandalone
          ? await userService.removeStandaloneFromFavorites(photoId)
          : await userService.removeFromFavorites(photoId);

        const updateFn = (prev: UserPhoto[]) =>
          prev.map((p) =>
            p.event_photo_id === photoId || p.photo_id === photoId
              ? { ...p, is_favorited: false }
              : p
          );
        setFavoritePhotos((prev) =>
          prev.filter((p) => p.event_photo_id !== photoId && p.photo_id !== photoId)
        );
        sonnerToast.success("Foto dihapus dari favorit");
      } else {
        isStandalone
          ? await userService.addStandaloneToFavorites(photoId)
          : await userService.addToFavorites(photoId);
        sonnerToast.success("Foto ditambahkan ke favorit");
        if (activeTab === "favorite") loadFavoritePhotos();
      }
    } catch {
      sonnerToast.error("Gagal mengubah status favorit");
    }
  };

  const handleDownloadPhoto = async (photoId: string) => {
    try {
      const photo = [...photos, ...favoritePhotos, ...purchasedPhotos].find(
        (p) => p.event_photo_id === photoId || p.photo_id === photoId
      );
      if (!photo) {
        toast({ title: "Error", description: "Foto tidak ditemukan", variant: "destructive" });
        return;
      }

      const cta =
        photo.cta ||
        (photo.is_purchased ? "DOWNLOAD" : photo.is_for_sale === false ? "FREE_DOWNLOAD" : "BUY");

      if (cta === "BUY") {
        toast({ title: "Foto belum dibeli", description: "Silakan beli foto terlebih dahulu.", variant: "destructive" });
        handleBuyPhoto(photo);
        return;
      }

      setDownloadingIds((prev) => new Set(prev).add(photoId));

      const filename = photo.filename || `foto-${photoId}.jpg`;
      const isStandalone = photo.type === "standalone";
      const downloadId = isStandalone ? photo.photo_id : photo.event_photo_id;

      try {
        const blob = isStandalone
          ? await userService.downloadStandalonePhotoBlob(downloadId)
          : await userService.downloadPhotoBlob(downloadId);

        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        toast({ title: "Download berhasil! ", description: `${filename} telah diunduh` });
      } catch (downloadErr: any) {
        if (downloadErr.response?.status === 403) {
          toast({ title: "Foto belum dibeli", description: "Silakan beli foto terlebih dahulu.", variant: "destructive" });
          handleBuyPhoto(photo);
          return;
        }
        const fallbackUrl = photo.download_url || photo.preview_url;
        if (fallbackUrl) {
          const response = await fetch(fallbackUrl);
          if (!response.ok) throw new Error("Download gagal");
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
          toast({ title: "Download berhasil! ", description: `${filename} telah diunduh` });
        } else {
          throw downloadErr;
        }
      }
    } catch {
      toast({ title: "Download gagal", description: "Gagal mengunduh foto.", variant: "destructive" });
    } finally {
      setDownloadingIds((prev) => { const s = new Set(prev); s.delete(photoId); return s; });
    }
  };

  const handleDownloadAll = async () => {
    toast({ title: "Mempersiapkan unduhan", description: `Mengunduh ${filteredPhotos.length} foto...` });
    for (const photo of filteredPhotos) {
      await handleDownloadPhoto(photo.photo_id);
      await new Promise((r) => setTimeout(r, 300));
    }
  };

  const handlePhotoClick = (photo: UserPhoto) => { setSelectedPhoto(photo); setIsModalOpen(true); };
  const handleModalClose = () => { setIsModalOpen(false); setSelectedPhoto(null); };
  const handleViewFullscreen = () => { setIsModalOpen(false); setIsLightboxOpen(true); };
  const handleBuyPhoto = (photo: UserPhoto) => { setPhotoToPurchase(photo); setIsPurchaseModalOpen(true); };

  const handlePurchaseSuccess = async (downloadUrl?: string) => {
    if (photoToPurchase) {
      const purchasedId = photoToPurchase.event_photo_id;
      const updateFn = (prev: UserPhoto[]) =>
        prev.map((p) =>
          p.event_photo_id === purchasedId
            ? { ...p, is_purchased: true, cta: "DOWNLOAD" as const, download_url: downloadUrl }
            : p
        );
      setFavoritePhotos(updateFn);

      try {
        const escrowResponse = await buyerEscrowService.getMyPurchases();
        if (escrowResponse.success && escrowResponse.data) {
          const purchasesWithEscrow: UserPhoto[] = escrowResponse.data.map((purchase) => ({
            photo_id: purchase.photo.id,
            event_photo_id: purchase.photo.id,
            filename: purchase.photo.filename,
            event_id: purchase.transaction_id,
            event_name: purchase.photo.event_name,
            event_date: purchase.purchased_at,
            event_location: null,
            preview_url: purchase.photo.preview_url || "",
            download_url: purchase.photo.download_url || "",
            is_purchased: true,
            is_favorited: false,
            is_for_sale: false,
            price_cash: purchase.payment.amount,
            price_points: null,
            cta: purchase.escrow.can_download ? "DOWNLOAD" : "VIEW",
            photographer_name: purchase.photographer.name,
            photographer_id: purchase.photographer.id,
            escrow_status: purchase.escrow.status,
            escrow_transaction_id: purchase.transaction_id,
            escrow_can_confirm: purchase.escrow.can_confirm,
            escrow_can_download: purchase.escrow.can_download,
            escrow_deadline: purchase.escrow.deadline,
            escrow_hours_remaining: purchase.escrow.hours_remaining,
            escrow_revision_count: purchase.escrow.revision_count,
            escrow_max_revisions: purchase.escrow.max_revisions,
            escrow_status_message: purchase.escrow.status_message,
            delivery_version: purchase.delivery?.version || null,
            delivery_uploaded_at: purchase.delivery?.uploaded_at || null,
            type: "event",
          } as UserPhoto));
          setPurchasedPhotos(purchasesWithEscrow);
        } else {
          loadPurchasedPhotos();
        }
      } catch {
        loadPurchasedPhotos();
      }
    }

    setIsPurchaseModalOpen(false);
    setPhotoToPurchase(null);
    sonnerToast.success("Foto berhasil dibeli! Anda sekarang bisa mengunduh foto ini.");
  };

  const handleNext = () => {
    if (!selectedPhoto) return;
    const idx = filteredPhotos.findIndex((p) => p.photo_id === selectedPhoto.photo_id);
    if (idx < filteredPhotos.length - 1) setSelectedPhoto(filteredPhotos[idx + 1]);
  };

  const handlePrevious = () => {
    if (!selectedPhoto) return;
    const idx = filteredPhotos.findIndex((p) => p.photo_id === selectedPhoto.photo_id);
    if (idx > 0) setSelectedPhoto(filteredPhotos[idx - 1]);
  };

  const selectedPhotoIndex = selectedPhoto
    ? filteredPhotos.findIndex((p) => p.event_photo_id === selectedPhoto.event_photo_id)
    : -1;

  const tabs = [
    { id: "temuan" as TabType, label: "Temuan", icon: Eye, count: photos.filter((p) => !p.is_purchased).length, color: "from-blue-500 to-blue-600" },
    { id: "favorite" as TabType, label: "Favorit", icon: Heart, count: favoritePhotos.length, color: "from-pink-500 to-red-500" },
    { id: "koleksi" as TabType, label: "Koleksi", icon: ShoppingBag, count: purchasedPhotos.length, color: "from-lime-400 to-emerald-500" },
  ];

  const currentTabLoading =
    (activeTab === "favorite" && isLoadingFavorites) ||
    (activeTab === "koleksi" && isLoadingPurchased);

  // ── Loading awal ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Header />
        <main className="flex-1 py-8">
          <div className="container max-w-7xl">
            <AutoMatchBanner state="searching" count={0} source={matchSource} />
            <Skeleton className="h-8 w-64 mb-4" />
            <Skeleton className="h-12 w-full mb-6" />
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="aspect-square w-full" />
                  <div className="p-3"><Skeleton className="h-8 w-full" /></div>
                </Card>
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // ── Empty state ───────────────────────────────────────────────
  if (!loading && photos.length === 0 && favoritePhotos.length === 0 && purchasedPhotos.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Header />
        <main className="flex-1 py-8">
          <div className="container max-w-7xl">
            <Link to="/user/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-all">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Dashboard
            </Link>
            <AutoMatchBanner state={matchState} count={0} source={matchSource} />
            <Card className="bg-white">
              <div className="p-10 text-center md:p-14">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-xl bg-blue-50">
                  <Camera className="h-8 w-8 text-blue-600" />
                </div>
                <h2 className="mb-2 text-xl font-semibold tracking-tight text-slate-900">
                  {matchState === "empty" ? "Belum ada foto ditemukan" : "Sedang mencarikan foto Anda"}
                </h2>
                <p className="mx-auto mb-7 max-w-md text-sm leading-relaxed text-slate-500">
                  {matchState === "empty"
                    ? "Foto Anda akan otomatis muncul di sini ketika fotografer mengunggah dari event yang Anda hadiri."
                    : "AI kami sedang memindai semua foto dari event. Halaman ini akan otomatis memperbarui."}
                </p>
                <Button onClick={() => navigate("/user/scan-face")} size="lg">
                  <Camera className="mr-2 h-5 w-5" />
                  Pindai Wajah Sekarang
                </Button>
              </div>
            </Card>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // ── Main render ───────────────────────────────────────────────
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      <main className="flex-1 py-6">
        <div className="container max-w-7xl">

          {/* Header */}
          <div className="mb-6">
            <Link to="/user/dashboard" className="mb-3 inline-flex items-center gap-2 text-[13px] text-slate-500 transition-colors hover:text-slate-900">
              <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
              Kembali ke Dashboard
            </Link>
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <h1 className="mb-1 text-2xl font-semibold tracking-tight text-slate-900">
                  Ambil Foto{" "}
                  {activeTab === "temuan" ? "Temuan" : activeTab === "favorite" ? "Favorit" : "Koleksi"}
                </h1>
                <p className="text-sm text-slate-500">
                  {reloading
                    ? "Memperbarui daftar foto..."
                    : filteredPhotos.length === 0
                    ? "Tidak ada foto di tab ini"
                    : `${filteredPhotos.length} foto ditemukan`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Link to="/user/scan-face">
                  <Button variant="outline" size="sm">
                    <Camera className="mr-2 h-4 w-4" />
                    Pindai Lagi
                  </Button>
                </Link>
                {/* Tombol manual refresh */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={reloadPhotos}
                  disabled={reloading}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${reloading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
                {filteredPhotos.length > 0 && activeTab === "koleksi" && (
                  <Button onClick={handleDownloadAll} size="sm" variant="accent">
                    <Download className="mr-2 h-4 w-4" />
                    Download ({filteredPhotos.length})
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* ── Banner foto baru dari polling ── */}
          {showNewBanner && (
            <NewPhotosBanner
              count={newPhotosCount}
              onReload={reloadPhotos}
              onDismiss={dismissBanner}
            />
          )}

          {/* ── Banner status AI matching (hanya di tab temuan) ── */}
          {activeTab === "temuan" && !showNewBanner && (
            <AutoMatchBanner
              state={matchState}
              count={photos.filter((p) => !p.is_purchased).length}
              source={matchSource}
            />
          )}

          {/* Tabs */}
          <div className="mb-5 overflow-x-auto">
            <div className="inline-flex gap-1 rounded-lg border border-slate-200 bg-white p-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button key={tab.id} onClick={() => handleTabChange(tab.id)} className="relative">
                    <div className={`relative rounded-md px-3 py-2 transition-colors ${isActive ? "bg-blue-50" : "hover:bg-slate-50"}`}>
                      <div className="flex items-center gap-2">
                        <div className={`rounded p-1 ${isActive ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"}`}>
                          <Icon className={`h-3.5 w-3.5 ${isActive ? "text-blue-700" : "text-slate-500"}`} />
                        </div>
                        <span className={`whitespace-nowrap text-[13px] font-medium ${isActive ? "text-blue-700" : "text-slate-600"}`}>{tab.label}</span>
                        <div className={`min-w-[22px] rounded px-1.5 py-0.5 text-center text-[11px] font-semibold ${isActive ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                          {tab.count}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter & Controls */}
          {filteredPhotos.length > 0 && (
            <Card className="mb-5 border border-slate-100 shadow-sm bg-white rounded-xl overflow-hidden">
              <div className="p-3">
                <div className="flex flex-col md:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Cari foto, event, atau lokasi..." className="pl-9 border focus:border-blue-400 rounded-xl bg-white" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                  </div>
                  <Select value={selectedEvent} onValueChange={setSelectedEvent}>
                    <SelectTrigger className="w-full md:w-[180px] border rounded-xl bg-white">
                      <Filter className="mr-2 h-4 w-4" />
                      <SelectValue placeholder="Acara" />
                    </SelectTrigger>
                    <SelectContent>
                      {events.map((event) => (
                        <SelectItem key={event.value} value={event.value}>{event.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-full md:w-[160px] border rounded-xl bg-white">
                      <SelectValue placeholder="Urutkan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Terbaru</SelectItem>
                      <SelectItem value="oldest">Terlama</SelectItem>
                      {activeTab === "temuan" && <SelectItem value="match">Kecocokan Terbaik</SelectItem>}
                      <SelectItem value="event">Acara / Lokasi</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex gap-1 border border-slate-200 rounded-xl p-1 bg-white">
                    <Button variant={viewMode === "grid" ? "secondary" : "ghost"} size="sm" onClick={() => setViewMode("grid")} className="h-8 w-8 p-0 rounded-lg">
                      <Grid3x3 className="h-4 w-4" />
                    </Button>
                    <Button variant={viewMode === "list" ? "secondary" : "ghost"} size="sm" onClick={() => setViewMode("list")} className="h-8 w-8 p-0 rounded-lg">
                      <List className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Reloading overlay hint */}
          {reloading && (
            <div className="mb-4 flex items-center gap-2 text-sm text-blue-600">
              <Loader2 className="h-4 w-4 animate-spin" />
              Memuat foto-foto terbaru...
            </div>
          )}

          {/* Photo Grid/List */}
          {currentTabLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Card key={i} className="overflow-hidden border rounded-xl">
                  <Skeleton className="aspect-square w-full" />
                  <div className="p-3"><Skeleton className="h-8 w-full" /></div>
                </Card>
              ))}
            </div>
          ) : filteredPhotos.length === 0 ? (
            <Card className="border border-slate-200 shadow-sm p-12 text-center bg-white rounded-xl">
              {activeTab === "temuan" && (
                <>
                  <div className="relative w-20 h-20 mx-auto mb-4">
                    <div className="absolute inset-0 rounded-full bg-blue-50" />
                    <div className="absolute inset-2 flex items-center justify-center rounded-full bg-white">
                      <Sparkles className="h-10 w-10 text-blue-500" />
                    </div>
                  </div>
                  <h3 className="mb-2 text-xl font-semibold tracking-tight text-slate-900">
                    Semua Foto Sudah Dibeli!
                  </h3>
                  <p className="text-muted-foreground mb-6">
                    Luar biasa! Coba pindai wajah lagi untuk menemukan foto baru.
                  </p>
                </>
              )}
              {activeTab === "favorite" && (
                <>
                  <Heart className="h-16 w-16 text-pink-400 mx-auto mb-4" />
                  <h3 className="text-2xl font-semibold mb-2">Belum Ada Foto Favorit</h3>
                  <p className="text-muted-foreground mb-6">Tandai foto favorit dengan menekan tombol hati.</p>
                </>
              )}
              {activeTab === "koleksi" && (
                <>
                  <ShoppingBag className="h-16 w-16 text-lime-400 mx-auto mb-4" />
                  <h3 className="text-2xl font-semibold mb-2">Koleksi Masih Kosong</h3>
                  <p className="text-muted-foreground mb-6">Mulai beli foto favorit untuk membangun koleksi.</p>
                </>
              )}
              <Button variant="outline" onClick={() => { setSelectedEvent("all"); setSearchQuery(""); if (activeTab !== "temuan") handleTabChange("temuan"); }} className="border rounded-xl">
                {activeTab === "temuan" ? "Hapus Filter" : "Lihat Temuan"}
              </Button>
            </Card>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredPhotos.map((photo) => (
                <PhotoCard
                  key={photo.photo_id}
                  photo={photo}
                  onDownload={handleDownloadPhoto}
                  onBuy={() => handleBuyPhoto(photo)}
                  onToggleFavorite={() => handleToggleFavorite(photo)}
                  isDownloading={downloadingIds.has(photo.photo_id)}
                  onClick={() => handlePhotoClick(photo)}
                  authenticatedPreview
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredPhotos.map((photo) => (
                <PhotoListItem
                  key={photo.photo_id}
                  photo={photo}
                  onDownload={handleDownloadPhoto}
                  onBuy={() => handleBuyPhoto(photo)}
                  onToggleFavorite={() => handleToggleFavorite(photo)}
                  isDownloading={downloadingIds.has(photo.photo_id)}
                  onClick={() => handlePhotoClick(photo)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />

      <PhotoDetailModal
        photo={selectedPhoto as any}
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onDownload={() => selectedPhoto && handleDownloadPhoto(selectedPhoto.event_photo_id)}
        onBuy={() => selectedPhoto && handleBuyPhoto(selectedPhoto)}
        onToggleFavorite={() => selectedPhoto && handleToggleFavorite(selectedPhoto)}
        onView={handleViewFullscreen}
        onNext={handleNext}
        onPrevious={handlePrevious}
        isDownloading={selectedPhoto ? downloadingIds.has(selectedPhoto.event_photo_id) : false}
        hasNext={selectedPhotoIndex < filteredPhotos.length - 1}
        hasPrevious={selectedPhotoIndex > 0}
      />

      <PhotoLightbox
        photo={selectedPhoto as any}
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        onDownload={() => selectedPhoto && handleDownloadPhoto(selectedPhoto.event_photo_id)}
        onNext={handleNext}
        onPrevious={handlePrevious}
        isDownloading={selectedPhoto ? downloadingIds.has(selectedPhoto.event_photo_id) : false}
        hasNext={selectedPhotoIndex < filteredPhotos.length - 1}
        hasPrevious={selectedPhotoIndex > 0}
      />

      {photoToPurchase && (
        <PhotoPurchaseModal
          isOpen={isPurchaseModalOpen}
          onClose={() => { setIsPurchaseModalOpen(false); setPhotoToPurchase(null); }}
          photo={{
            id: photoToPurchase.event_photo_id,
            filename: photoToPurchase.filename || "Foto",
            event_name: photoToPurchase.event_name || photoToPurchase.place_name || "Foto",
            price_cash: photoToPurchase.price_cash || photoToPurchase.price || 30000,
            price_points: photoToPurchase.price_points || photoToPurchase.price_in_points || 6,
            type: photoToPurchase.type,
          }}
          userPointBalance={userPointBalance}
          onPurchaseSuccess={handlePurchaseSuccess}
        />
      )}
    </div>
  );
};

export default PhotoGallery;