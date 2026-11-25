import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AuthenticatedImage } from "@/components/AuthenticatedImage";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  Camera, Scan, Image, Calendar, /* HIDDEN: Wallet, CreditCard */
  ArrowRight, ShoppingCart, Download, TrendingUp, Award, 
  Sparkles, Eye, Star, MapPin, Clock, ChevronRight, Grid3x3,
  Zap, Heart, Map as MapIcon, Briefcase, CheckCircle, XCircle,
  AlertCircle, MessageCircle, Bell, Package, RefreshCw,
  ShoppingBag, Users, Newspaper, ChevronDown, Activity,
  CameraIcon, UserCheck, Layers, Loader2
} from "lucide-react";
import { userService, UserPhoto } from "@/services/api/user.service";
import { paymentService, UserWallet } from "@/services/api/payment.service";
import { photographerUpgradeService, UpgradeStatus } from "@/services/api/photographer.upgrade.service";
import { aiService } from "@/services/api/ai.service";
import { buyerEscrowService, BuyerPurchase, buyerEscrowHelpers } from "@/services/api/buyer.escrow.service";
import { chatService } from "@/services/api/chat.service";
import DashboardShell, { DashboardNavGroup } from "@/components/layout/DashboardShell";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { formatRupiah } from "@/utils/currency";

const UserDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [photos, setPhotos] = useState<UserPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // BARU: status AI matching background
  const [isMatchingBackground, setIsMatchingBackground] = useState(false);

  const [wallet, setWallet] = useState<UserWallet | null>(null);
  const [purchasedCount, setPurchasedCount] = useState(0);
  const [activeTab, setActiveTab] = useState<'overview' | 'recent' | 'events' | 'purchases'>('overview');
  const [upgradeStatus, setUpgradeStatus] = useState<UpgradeStatus | null>(null);

  const [recentPurchases, setRecentPurchases] = useState<BuyerPurchase[]>([]);
  const [isPurchasesLoading, setIsPurchasesLoading] = useState(false);
  const [chattingId, setChattingId] = useState<string | null>(null);
  const [unreadChats, setUnreadChats] = useState(0);

  useEffect(() => {
    loadData();

    // A user who enrolled once should see new matches after a normal login.
    // Ask AI Service to reconcile any missed uploads, then keep the dashboard
    // fresh while it stays open.
    userService.refreshAiMatches().catch(() => {});
    const interval = setInterval(() => {
      if (!document.hidden) loadPhotosCached();
    }, 15000);
    const refreshWhenVisible = () => {
      if (!document.hidden) loadPhotosCached();
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    await Promise.all([
      loadPhotosCached(), // Ganti: ambil cache dulu, instant
      loadUpgradeStatus(),
      loadRecentPurchases(),
      loadUnreadChats(),
    ]);
    setIsLoading(false);
  };

  // DIGANTI: load dari cache DB dulu (tidak trigger AI matching)
  const loadPhotosCached = async () => {
    try {
      const [eventRes, standaloneRes] = await Promise.all([
        userService.getMyPhotos({ limit: 100 }),
        userService.getMyStandalonePhotos({ limit: 100 }).catch(() => ({ success: false, data: [] })),
      ]);

      const eventPhotos: UserPhoto[] = eventRes.success && eventRes.data ? eventRes.data : [];
      const standalonePhotos: UserPhoto[] = standaloneRes.success && standaloneRes.data ? standaloneRes.data : [];

      // `/my-photos` already includes standalone matches; `/my-standalone-photos`
      // is only a filtered subset, so concatenating both counted the same photo
      // twice. Keep one entry per photo_id.
      const byPhoto = new Map<string, UserPhoto>();
      for (const photo of [...eventPhotos, ...standalonePhotos]) {
        const id = photo.photo_id || photo.event_photo_id;
        if (id && !byPhoto.has(id)) byPhoto.set(id, photo);
      }
      setPhotos([...byPhoto.values()]);
    } catch {
      setPhotos([]);
    }
  };

  const loadUpgradeStatus = async () => {
    try {
      const response = await photographerUpgradeService.getUpgradeStatus();
      if (response.success && response.data) setUpgradeStatus(response.data);
    } catch {}
  };

  const loadRecentPurchases = async () => {
    try {
      setIsPurchasesLoading(true);
      const response = await buyerEscrowService.getMyPurchases({ limit: 3 });
      if (response.success && response.data) setRecentPurchases(response.data);
    } catch {}
    finally { setIsPurchasesLoading(false); }
  };

  const loadUnreadChats = async () => {
    try {
      const chats = await chatService.getMyChats();
      const unread = chats.reduce((sum, c) => sum + (c.unread_count || 0), 0);
      setUnreadChats(unread);
    } catch {}
  };

  const handleChatWithPhotographer = async (purchase: BuyerPurchase) => {
    try {
      setChattingId(purchase.transaction_id);
      const chat = await chatService.createOrGetDirectChat(
        purchase.photographer.id,
        purchase.photo.id
      );
      navigate(`/user/chat/${chat.id}`);
    } catch {
      toast.error("Gagal membuka chat");
    } finally {
      setChattingId(null);
    }
  };

  const eventStats = useMemo(() => {
    const events: Map<string, { 
      name: string; photos: UserPhoto[];
      location: string; date: string;
      purchased: number; totalValue: number;
      event_id: string;
    }> = new Map();
    photos.forEach(photo => {
      const key = photo.event_id || photo.event_name || "unknown";
      const existing = events.get(key);
      if (existing) {
        existing.photos.push(photo);
        if (photo.is_purchased) existing.purchased += 1;
        existing.totalValue += photo.price_cash || 0;
      } else {
        events.set(key, {
          name: photo.event_name || 'Event Tidak Diketahui',
          photos: [photo],
          location: photo.event_location || 'Lokasi Tidak Diketahui',
          date: photo.event_date || '',
          purchased: photo.is_purchased ? 1 : 0,
          totalValue: photo.price_cash || 0,
          event_id: photo.event_id || key,
        });
      }
    });
    return Array.from(events.values())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [photos]);

  const topEvents = useMemo(() => eventStats.slice(0, 3), [eventStats]);

  const stats = useMemo(() => {
    const totalPhotos = photos.length;
    const purchased = photos.filter(p => p.is_purchased).length;
    const totalValue = photos.reduce((sum, p) => sum + (p.price_cash || 0), 0);
    const avgMatch = photos.length > 0 
      ? Math.round(photos.reduce((sum, p) => sum + (p.similarity || 0), 0) / photos.length * 100)
      : 0;
    return {
      totalPhotos, purchased,
      notPurchased: totalPhotos - purchased,
      totalValue, savedValue: purchased > 0 ? purchased * 30000 : 0,
      avgMatch, events: eventStats.length
    };
  }, [photos, eventStats]);

  const recentPhotos = useMemo(() => {
    return photos
      .sort((a, b) => new Date(b.event_date || 0).getTime() - new Date(a.event_date || 0).getTime())
      .slice(0, 8);
  }, [photos]);

  const favoritePhotos = useMemo(() => {
    return [...photos].sort((a, b) => (b.similarity || 0) - (a.similarity || 0)).slice(0, 6);
  }, [photos]);

  const getPurchaseStatusBadge = (status: string) => {
    const map: Record<string, { label: string; className: string }> = {
 'HELD': { label: 'Menunggu Upload', className: 'bg-blue-100 text-blue-700' },
 'WAITING_CONFIRMATION':{ label: 'Perlu Konfirmasi', className: 'bg-amber-100 text-amber-700' },
 'REVISION_REQUESTED': { label: 'Revisi', className: 'bg-orange-100 text-orange-700' },
 'RELEASED': { label: 'Selesai', className: 'bg-emerald-100 text-emerald-700' },
 'REFUNDED': { label: 'Dikembalikan', className: 'bg-slate-100 text-slate-700' },
 'NOT_APPLICABLE': { label: 'Diproses', className: 'bg-slate-100 text-slate-600' },
    };
    const s = map[status] || { label: status, className: 'bg-slate-100 text-slate-600' };
    return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.className}`}>{s.label}</span>;
  };

  const needsConfirmCount = recentPurchases.filter(p => p.escrow.status === 'WAITING_CONFIRMATION').length;

  const USER_NAV: DashboardNavGroup[] = [
    {
      label: "Ringkasan",
      items: [{ to: "/user/dashboard", label: "Dasbor", icon: Grid3x3, end: true }],
    },
    {
      label: "Foto saya",
      items: [
        { to: "/user/photos", label: "Galeri foto", icon: Image },
        { to: "/user/events", label: "Event", icon: Calendar },
        { to: "/user/fotomap", label: "Fotomap", icon: MapIcon },
        { to: "/user/scan-face", label: "Pindai wajah", icon: Scan },
      ],
    },
    {
      label: "Transaksi",
      items: [
        { to: "/user/purchases", label: "Pembelian", icon: ShoppingBag },
        // HIDDEN: FotoPoin wallet
        // { to: "/user/wallet", label: "Dompet", icon: Wallet },
        // HIDDEN: FotoPoin top-up
        // { to: "/user/topup", label: "Isi poin", icon: CreditCard },
      ],
    },
    {
      label: "Akun",
      items: [
        { to: "/user/chat", label: "Pesan", icon: MessageCircle },
        { to: "/user/photographers", label: "Cari fotografer", icon: Users },
        { to: "/user/upgrade-to-photographer", label: "Jadi fotografer", icon: CameraIcon },
        { to: "/user/profile", label: "Profil", icon: UserCheck },
      ],
    },
  ];

  const quickActions = [
    {
      icon: Camera,
      label: "Hi-Res foto",
      description: "Unduh versi resolusi tinggi",
      href: "/user/purchases",
      badge: needsConfirmCount > 0 ? needsConfirmCount : null,
      accent: false,
    },
    {
      icon: MapIcon,
      label: "Fotomap",
      description: "Jelajahi event di peta",
      href: "/user/fotomap",
      badge: null,
      accent: false,
    },
    {
      icon: Grid3x3,
      label: "Ambil foto",
      description: `${stats.totalPhotos} foto ditemukan`,
      href: "/user/photos",
      badge: null,
      accent: true,
    },
    {
      icon: Calendar,
      label: "Event saya",
      description: `${stats.events} event`,
      href: "/user/events",
      badge: null,
      accent: false,
    },
    {
      icon: MessageCircle,
      label: "Pesan",
      description: "Chat dengan fotografer",
      href: "/user/chat",
      badge: unreadChats > 0 ? unreadChats : null,
      accent: false,
    },
  ];

  const tabs = [
    { id: "overview", label: "Ringkasan", icon: Sparkles, badge: null as number | null },
    { id: "purchases", label: "Pembelian saya", icon: ShoppingBag, badge: needsConfirmCount > 0 ? needsConfirmCount : null },
    { id: "recent", label: "Foto terbaru", icon: Clock, badge: null },
    { id: "events", label: "Event", icon: Calendar, badge: stats.events > 0 ? stats.events : null },
  ];

  const collectionProgress = stats.totalPhotos > 0 ? (stats.purchased / stats.totalPhotos) * 100 : 0;
  const firstName = user?.full_name?.split(" ")[0] || "Pengguna";

  return (
    <DashboardShell
      role="user"
      groups={USER_NAV}
      headerRight={
        <>
          {unreadChats > 0 && (
            <Link
              to="/user/chat"
              aria-label={`${unreadChats} pesan belum dibaca`}
              className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-50"
            >
              <MessageCircle className="h-4 w-4" />
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white" />
            </Link>
          )}
          {needsConfirmCount > 0 && (
            <Link
              to="/user/purchases"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[12px] font-medium text-amber-900 transition-colors hover:bg-amber-100"
            >
              <Bell className="h-3.5 w-3.5" />
              {needsConfirmCount} konfirmasi
            </Link>
          )}
          <Link to="/user/scan-face">
            <Button size="sm" className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700">
              <Scan className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Pindai wajah</span>
            </Button>
          </Link>
        </>
      }
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="dash-label">Dasbor pengguna</p>
          <h1 className="mt-2 text-[26px] font-semibold tracking-tight text-slate-900">
            Halo, {firstName}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            {photos.length > 0
              ? `${stats.totalPhotos} foto dari ${stats.events} event sudah terkumpul.`
              : "Pindai wajah untuk menemukan foto Anda di setiap acara."}
            {isMatchingBackground && (
              <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                <Loader2 className="h-3 w-3 animate-spin" />
                Mencari foto baru
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Collection progress */}
      {stats.totalPhotos > 0 && (
        <section className="dash-card mt-6 p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="dash-label">Progres koleksi</p>
              <p className="mt-2 text-sm text-slate-600">
                <span className="text-base font-semibold text-slate-900">{stats.purchased}</span> dari{" "}
                {stats.totalPhotos} foto sudah dimiliki
              </p>
            </div>
            <p className="text-sm font-medium text-slate-700">{Math.round(collectionProgress)}%</p>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${collectionProgress}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {stats.notPurchased > 0
              ? `${stats.notPurchased} foto menunggu untuk dibeli · rata-rata kecocokan ${stats.avgMatch}%`
              : `Semua foto sudah dimiliki · rata-rata kecocokan ${stats.avgMatch}%`}
          </p>
        </section>
      )}

      {/* Upgrade status */}
      {upgradeStatus?.has_request && upgradeStatus.current_request && (
        <section
          className={`mt-3 flex flex-col gap-3 rounded-xl border border-slate-200 border-l-[3px] p-4 sm:flex-row sm:items-start sm:justify-between ${
            upgradeStatus.current_request.status === "pending"
              ? "border-l-amber-400 bg-white"
              : upgradeStatus.current_request.status === "approved"
                ? "border-l-emerald-500 bg-emerald-50/40"
                : "border-l-rose-400 bg-rose-50/40"
          }`}
        >
          <div className="flex gap-3">
            {upgradeStatus.current_request.status === "pending" && (
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            )}
            {upgradeStatus.current_request.status === "approved" && (
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            )}
            {upgradeStatus.current_request.status === "rejected" && (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            )}
            <div>
              <p className="text-[13px] font-semibold text-slate-900">
                {upgradeStatus.current_request.status === "pending" && "Permintaan upgrade sedang diproses"}
                {upgradeStatus.current_request.status === "approved" && "Upgrade berhasil"}
                {upgradeStatus.current_request.status === "rejected" && "Permintaan upgrade ditolak"}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {upgradeStatus.current_request.status === "pending" &&
 "Tim kami sedang meninjau dokumen Anda. Proses ini biasanya memakan waktu 1–3 hari kerja."}
                {upgradeStatus.current_request.status === "approved" &&
 "Akun Anda kini berperan sebagai fotografer. Anda dapat membuat event dan mengunggah foto."}
                {upgradeStatus.current_request.status === "rejected" &&
                  upgradeStatus.current_request.rejection_reason}
              </p>
            </div>
          </div>
          <Link
            to="/user/upgrade-status"
            className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-blue-700 hover:text-blue-800"
          >
            Lihat detail
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      )}

      {/* Stats */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {isLoading ? (
          [...Array(3)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)
        ) : (
          <>
            <div className="dash-card p-5">
              <div className="flex items-start justify-between">
                <p className="dash-label">Foto ditemukan</p>
                <Image className="h-4 w-4 text-slate-300" />
              </div>
              <p className="mt-4 dash-metric">{stats.totalPhotos}</p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                <TrendingUp className="h-3 w-3 text-emerald-600" />
                {stats.avgMatch}% rata-rata kecocokan
              </p>
            </div>
            <div className="dash-card p-5">
              <div className="flex items-start justify-between">
                <p className="dash-label">Event</p>
                <Calendar className="h-4 w-4 text-slate-300" />
              </div>
              <p className="mt-4 dash-metric">{stats.events}</p>
              <p className="mt-2 truncate text-xs text-slate-500">
                {topEvents.length > 0 ? `Terbaru: ${topEvents[0].name}` : "Belum ada event"}
              </p>
            </div>
            <div className="dash-card p-5">
              <div className="flex items-start justify-between">
                <p className="dash-label">Foto dimiliki</p>
                <Download className="h-4 w-4 text-slate-300" />
              </div>
              <p className="mt-4 dash-metric">{stats.purchased}</p>
              <p className="mt-2 text-xs text-slate-500">{stats.notPurchased} menunggu dibeli</p>
            </div>
          </>
        )}
      </div>

      {/* Quick actions */}
      <section className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-5">
          {quickActions.map((action) => (
            <Link
              key={action.href}
              to={action.href}
              className="group relative bg-white p-4 transition-colors hover:bg-slate-50"
            >
              {action.badge !== null && (
                <span className="absolute right-3 top-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-amber-950">
                  {action.badge}
                </span>
              )}
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  action.accent ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-600"
                }`}
              >
                <action.icon className="h-[18px] w-[18px]" />
              </span>
              <p className="mt-3 text-[13px] font-medium text-slate-800">{action.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{action.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Tabs */}
      <div className="mt-6 flex gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
              activeTab === tab.id
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
            {tab.badge !== null && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-semibold text-white">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === "overview" && (
        <div className="mt-4 space-y-3">
          <section className="dash-card flex flex-col gap-4 border-l-[3px] border-l-blue-600 p-5 md:flex-row md:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Scan className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="dash-section-title">Temukan lebih banyak foto Anda</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
                  Pindai wajah sekali, lalu sistem akan mencocokkan foto baru dari setiap event secara
                  otomatis.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link to="/user/fotomap">
                <Button variant="outline" size="sm" className="gap-1.5 border-slate-200 text-slate-700">
                  <MapPin className="h-3.5 w-3.5" />
                  Buka fotomap
                </Button>
              </Link>
              <Link to="/user/scan-face">
                <Button size="sm" className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700">
                  <Camera className="h-3.5 w-3.5" />
                  Pindai wajah
                </Button>
              </Link>
            </div>
          </section>

          {favoritePhotos.length > 0 && (
            <section className="dash-card">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="dash-section-title">Kecocokan terbaik</h2>
                  <p className="mt-1 text-xs text-slate-500">Foto dengan kemiripan wajah tertinggi</p>
                </div>
                <Link
                  to="/user/photos"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-700 hover:text-blue-800"
                >
                  Semua
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
                {favoritePhotos.map((photo) => (
                  <Link key={photo.photo_id} to="/user/photos" className="group block">
                    <div className="relative aspect-square overflow-hidden rounded-lg bg-slate-100">
                      <AuthenticatedImage
                        src={photo.preview_url || aiService.getPreviewUrl(photo.photo_id)}
                        alt={photo.filename}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 backdrop-blur">
                        {Math.round((photo.similarity || 0) * 100)}%
                      </span>
                      {photo.is_purchased && (
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          Dimiliki
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {recentPurchases.length > 0 && (
            <section className="dash-card">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="dash-section-title">Pembelian terbaru</h2>
                <Link
                  to="/user/purchases"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-700 hover:text-blue-800"
                >
                  Semua
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {recentPurchases.map((purchase) => (
                  <div key={purchase.transaction_id} className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {purchase.photo.preview_url ? (
                          <AuthenticatedImage
                            src={purchase.photo.preview_url}
                            alt={purchase.photo.filename}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Package className="h-5 w-5 text-slate-400" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-slate-800">
                          {purchase.photo.filename}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {purchase.photo.event_name} · {purchase.photographer.name}
                        </p>
                        <div className="mt-1">{getPurchaseStatusBadge(purchase.escrow.status)}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="mr-1 text-[13px] font-semibold text-slate-800">
                          {purchase.payment.amount_formatted}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-500 hover:text-blue-600"
                          onClick={() => handleChatWithPhotographer(purchase)}
                          disabled={chattingId === purchase.transaction_id}
                        >
                          {chattingId === purchase.transaction_id ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <MessageCircle className="h-4 w-4" />
                          )}
                        </Button>
                        {purchase.escrow.can_download && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-500 hover:text-blue-600"
                            onClick={() => {
                              if (purchase.photo.download_url) {
                                const a = document.createElement("a");
                                a.href = purchase.photo.download_url;
                                a.download = purchase.photo.filename;
                                a.click();
                              }
                            }}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    {purchase.escrow.status === "WAITING_CONFIRMATION" && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2">
                        <div className="flex items-center gap-2 text-xs text-amber-900">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Konfirmasi dalam{" "}
                            <strong className="font-semibold">
                              {buyerEscrowHelpers.formatTimeRemaining(purchase.escrow.hours_remaining)}
                            </strong>
                          </span>
                        </div>
                        <Link to="/user/purchases">
                          <Button
                            size="sm"
                            className="h-7 bg-amber-500 px-2.5 text-xs text-amber-950 hover:bg-amber-400"
                          >
                            Konfirmasi
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {topEvents.length > 0 && (
            <section className="dash-card">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="dash-section-title">Event terbaru</h2>
                <Link
                  to="/user/events"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-700 hover:text-blue-800"
                >
                  Semua
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid gap-3 p-4 md:grid-cols-3">
                {topEvents.map((event, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => navigate(`/user/events/${event.name.toLowerCase().replace(/\s+/g, "-")}`)}
                    className="group overflow-hidden rounded-lg border border-slate-200 text-left transition-colors hover:border-slate-300"
                  >
                    <div className="relative h-28 overflow-hidden bg-slate-100">
                      {event.photos[0] && (
                        <AuthenticatedImage
                          src={event.photos[0].preview_url || aiService.getPreviewUrl(event.photos[0].photo_id)}
                          alt={event.name}
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/10 to-transparent" />
                      <p className="absolute bottom-2 left-3 right-3 truncate text-[13px] font-semibold text-white">
                        {event.name}
                      </p>
                    </div>
                    <div className="flex items-center justify-between px-3 py-2.5 text-[11px] text-slate-500">
                      <span>{event.photos.length} foto</span>
                      <span>{event.purchased} dimiliki</span>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Purchases */}
      {activeTab === "purchases" && (
        <div className="mt-4">
          <section className="dash-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="dash-section-title">Pembelian saya</h2>
                <p className="mt-1 text-xs text-slate-500">Status escrow dan unduhan foto Hi-Res</p>
              </div>
              <Link to="/user/purchases">
                <Button variant="outline" size="sm" className="gap-1.5 border-slate-200 text-slate-700">
                  Kelola semua
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {isPurchasesLoading ? (
                [...Array(3)].map((_, i) => (
                  <div key={i} className="p-4">
                    <Skeleton className="h-20 rounded-lg" />
                  </div>
                ))
              ) : recentPurchases.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <ShoppingBag className="mx-auto h-8 w-8 text-slate-300" />
                  <h3 className="mt-3 text-sm font-semibold text-slate-800">Belum ada pembelian</h3>
                  <p className="mt-1 text-xs text-slate-500">Beli foto Hi-Res dari event Anda.</p>
                  <Link to="/user/photos" className="mt-4 inline-block">
                    <Button size="sm" className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700">
                      <Image className="h-3.5 w-3.5" />
                      Lihat foto saya
                    </Button>
                  </Link>
                </div>
              ) : (
                recentPurchases.map((purchase) => (
                  <div key={purchase.transaction_id} className="p-4 md:p-5">
                    <div className="flex flex-col gap-4 md:flex-row">
                      <div className="h-20 w-full shrink-0 overflow-hidden rounded-lg bg-slate-100 md:w-24">
                        {purchase.photo.preview_url ? (
                          <AuthenticatedImage
                            src={purchase.photo.preview_url}
                            alt={purchase.photo.filename}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Package className="h-6 w-6 text-slate-400" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-slate-800">
                              {purchase.photo.filename}
                            </p>
                            <p className="truncate text-xs text-slate-500">{purchase.photo.event_name}</p>
                            <p className="truncate text-[11px] text-slate-400">
                              Fotografer: {purchase.photographer.name}
                            </p>
                          </div>
                          <div className="text-right">
                            {getPurchaseStatusBadge(purchase.escrow.status)}
                            <p className="mt-1 text-[13px] font-semibold text-slate-800">
                              {purchase.payment.amount_formatted}
                            </p>
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">{purchase.escrow.status_message}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleChatWithPhotographer(purchase)}
                            disabled={chattingId === purchase.transaction_id}
                            className="gap-1.5 border-slate-200 text-slate-700"
                          >
                            {chattingId === purchase.transaction_id ? (
                              <>
                                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                Membuka...
                              </>
                            ) : (
                              <>
                                <MessageCircle className="h-3.5 w-3.5" />
                                Chat fotografer
                              </>
                            )}
                          </Button>
                          {purchase.escrow.can_confirm && (
                            <Link to="/user/purchases">
                              <Button
                                size="sm"
                                className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700"
                              >
                                <CheckCircle className="h-3.5 w-3.5" />
                                Konfirmasi
                              </Button>
                            </Link>
                          )}
                          {purchase.escrow.can_download && purchase.photo.download_url && (
                            <Button
                              size="sm"
                              className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700"
                              onClick={() => {
                                const a = document.createElement("a");
                                a.href = purchase.photo.download_url!;
                                a.download = purchase.photo.filename;
                                a.click();
                                toast.success("Download dimulai!");
                              }}
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download Hi-Res
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            {recentPurchases.length > 0 && (
              <div className="border-t border-slate-100 px-5 py-3 text-right">
                <Link
                  to="/user/purchases"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-700 hover:text-blue-800"
                >
                  Lihat semua pembelian
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Recent photos */}
      {activeTab === "recent" && (
        <div className="mt-4">
          <section className="dash-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="dash-section-title">Foto terbaru</h2>
                <p className="mt-1 text-xs text-slate-500">{recentPhotos.length} foto terakhir</p>
              </div>
              {photos.length > 8 && (
                <Link
                  to="/user/photos"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-700 hover:text-blue-800"
                >
                  Semua {stats.totalPhotos} foto
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
            {isLoading ? (
              <div className="grid grid-cols-2 gap-3 p-4 md:grid-cols-4">
                {[...Array(8)].map((_, i) => (
                  <Skeleton key={i} className="aspect-square rounded-lg" />
                ))}
              </div>
            ) : recentPhotos.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 p-4 md:grid-cols-4">
                {recentPhotos.map((photo) => (
                  <Link key={photo.photo_id} to="/user/photos" className="group block">
                    <div className="relative aspect-square overflow-hidden rounded-lg bg-slate-100">
                      <AuthenticatedImage
                        src={photo.preview_url || aiService.getPreviewUrl(photo.photo_id)}
                        alt={photo.filename}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      {photo.is_purchased ? (
                        <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          <Download className="h-2.5 w-2.5" />
                          Dimiliki
                        </span>
                      ) : (
                        <span className="absolute right-1.5 top-1.5 rounded-full bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800 backdrop-blur">
                          {formatRupiah(photo.price_cash || 30000)}
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/80 to-transparent p-2.5">
                        <p className="truncate text-[11px] font-medium text-white">
                          {photo.event_name || "Event"}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="px-5 py-12 text-center">
                <Image className="mx-auto h-8 w-8 text-slate-300" />
                <h3 className="mt-3 text-sm font-semibold text-slate-800">Belum ada foto</h3>
                <p className="mt-1 text-xs text-slate-500">Mulai dengan memindai wajah Anda.</p>
                <Link to="/user/scan-face" className="mt-4 inline-block">
                  <Button size="sm" className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700">
                    <Camera className="h-3.5 w-3.5" />
                    Pindai wajah
                  </Button>
                </Link>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Events */}
      {activeTab === "events" && (
        <div className="mt-4">
          <section className="dash-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="dash-section-title">Event saya</h2>
                <p className="mt-1 text-xs text-slate-500">{eventStats.length} event dengan foto Anda</p>
              </div>
              <Link to="/user/events">
                <Button variant="outline" size="sm" className="gap-1.5 border-slate-200 text-slate-700">
                  <Calendar className="h-3.5 w-3.5" />
                  Semua event
                </Button>
              </Link>
            </div>
            {isLoading ? (
              <div className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-48 rounded-lg" />
                ))}
              </div>
            ) : eventStats.length > 0 ? (
              <div className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
                {eventStats.slice(0, 6).map((event, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => navigate(`/user/events/${event.name.toLowerCase().replace(/\s+/g, "-")}`)}
                    className="group overflow-hidden rounded-lg border border-slate-200 text-left transition-colors hover:border-slate-300"
                  >
                    <div className="relative h-32 overflow-hidden bg-slate-100">
                      {event.photos[0] && (
                        <AuthenticatedImage
                          src={event.photos[0].preview_url || aiService.getPreviewUrl(event.photos[0].photo_id)}
                          alt={event.name}
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/10 to-transparent" />
                      <div className="absolute inset-x-3 bottom-2.5">
                        <h3 className="truncate text-[13px] font-semibold text-white">{event.name}</h3>
                        <div className="mt-0.5 flex items-center gap-1 text-[11px] text-white/80">
                          <MapPin className="h-3 w-3" />
                          <span className="truncate">{event.location}</span>
                        </div>
                      </div>
                    </div>
                    <div className="px-3 py-3">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-lg font-semibold leading-none text-slate-900">
                            {event.photos.length}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500">total foto</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-semibold leading-none text-blue-700">
                            {event.purchased}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500">dimiliki</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {event.date
                            ? new Date(event.date).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "-"}
                        </span>
                        <span className="flex items-center gap-0.5 font-medium text-blue-700">
                          Lihat foto
                          <ChevronRight className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-5 py-12 text-center">
                <Calendar className="mx-auto h-8 w-8 text-slate-300" />
                <h3 className="mt-3 text-sm font-semibold text-slate-800">Belum ada event</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Event akan muncul setelah Anda menemukan foto.
                </p>
              </div>
            )}
            {eventStats.length > 6 && (
              <div className="border-t border-slate-100 px-5 py-3 text-right">
                <Link
                  to="/user/events"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-700 hover:text-blue-800"
                >
                  Lihat {eventStats.length - 6} event lainnya
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Upgrade CTA */}
      {!upgradeStatus?.has_request && (
        <section className="dash-card mt-3 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <CameraIcon className="h-[18px] w-[18px]" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-slate-800">Jadilah fotografer di AmbilFoto</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Unggah foto event, jual ke peserta, dan dapatkan penghasilan tambahan.
              </p>
            </div>
          </div>
          <Link to="/user/upgrade-to-photographer" className="shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Daftar jadi fotografer
            </Button>
          </Link>
        </section>
      )}
    </DashboardShell>
  );
};

export default UserDashboard;
