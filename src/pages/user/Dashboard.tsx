import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AuthenticatedImage } from "@/components/AuthenticatedImage";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Camera, Scan, Image as ImageIcon, Calendar, MapPin, ShoppingBag,
  MessageCircle, ChevronRight, Sparkles, Home, Loader2, Download,
} from "lucide-react";
import { userService, UserPhoto } from "@/services/api/user.service";
import { photographerUpgradeService, UpgradeStatus } from "@/services/api/photographer.upgrade.service";
import { aiService } from "@/services/api/ai.service";
import { buyerEscrowService, BuyerPurchase } from "@/services/api/buyer.escrow.service";
import { chatService } from "@/services/api/chat.service";
import DashboardShell, { DashboardNavGroup } from "@/components/layout/DashboardShell";
import { useAuth } from "@/contexts/AuthContext";

const UserDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [photos, setPhotos] = useState<UserPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [upgradeStatus, setUpgradeStatus] = useState<UpgradeStatus | null>(null);
  const [recentPurchases, setRecentPurchases] = useState<BuyerPurchase[]>([]);
  const [unreadChats, setUnreadChats] = useState(0);

  useEffect(() => {
    loadData();

    // A user who enrolled once should see new matches after a normal login.
    // Ask AI Service to reconcile any missed uploads, then keep the home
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    await Promise.all([
      loadPhotosCached(),
      loadUpgradeStatus(),
      loadRecentPurchases(),
      loadUnreadChats(),
    ]);
    setIsLoading(false);
  };

  const loadPhotosCached = async () => {
    try {
      const [eventRes, standaloneRes] = await Promise.all([
        userService.getMyPhotos({ limit: 100 }),
        userService.getMyStandalonePhotos({ limit: 100 }).catch(() => ({ success: false, data: [] })),
      ]);

      const eventPhotos: UserPhoto[] = eventRes.success && eventRes.data ? eventRes.data : [];
      const standalonePhotos: UserPhoto[] = standaloneRes.success && standaloneRes.data ? standaloneRes.data : [];

      // `/my-photos` already includes standalone matches; `/my-standalone-photos`
      // is only a filtered subset, so keep one entry per photo_id.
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
    } catch {
      /* status upgrade is optional; the home still works without it */
    }
  };

  const loadRecentPurchases = async () => {
    try {
      const response = await buyerEscrowService.getMyPurchases({ limit: 3 });
      if (response.success && response.data) setRecentPurchases(response.data);
    } catch {
      /* purchases are optional for the confirmation shortcut */
    }
  };

  const loadUnreadChats = async () => {
    try {
      const chats = await chatService.getMyChats();
      setUnreadChats(chats.reduce((sum, c) => sum + (c.unread_count || 0), 0));
    } catch {
      /* chat badge is optional */
    }
  };

  // The photos the user came for: the strongest face matches first.
  const bestMatches = useMemo(() => {
    return [...photos]
      .sort((a, b) => (b.similarity || 0) - (a.similarity || 0))
      .slice(0, 9);
  }, [photos]);

  const needsConfirmCount = recentPurchases.filter(p => p.escrow.status === "WAITING_CONFIRMATION").length;
  const firstName = user?.full_name?.split(" ")[0] || "Kamu";

  const USER_NAV: DashboardNavGroup[] = [
    {
      label: "Beranda",
      items: [{ to: "/user/dashboard", label: "Beranda", icon: Home, end: true }],
    },
    {
      label: "Foto saya",
      items: [
        { to: "/user/photos", label: "Ambil Foto", icon: ImageIcon },
        { to: "/user/events", label: "Event", icon: Calendar },
        { to: "/user/fotomap", label: "Fotomap", icon: MapPin },
        { to: "/user/scan-face", label: "Pindai wajah", icon: Scan },
      ],
    },
    {
      label: "Transaksi",
      items: [
        { to: "/user/purchases", label: "Pembelian", icon: ShoppingBag },
      ],
    },
    {
      label: "Akun",
      items: [
        { to: "/user/chat", label: "Pesan", icon: MessageCircle },
        { to: "/user/photographers", label: "Cari fotografer", icon: Camera },
        { to: "/user/upgrade-to-photographer", label: "Jadi fotografer", icon: Camera },
        { to: "/user/profile", label: "Profil", icon: Home },
      ],
    },
  ];

  const features = [
    {
      to: "/user/photos",
      label: "Ambil Foto",
      hint: "Foto hasil kecocokan wajah",
      icon: Camera,
      primary: true,
      badge: null as number | null,
    },
    {
      to: "/user/events",
      label: "Event",
      hint: "Event dengan fotomu",
      icon: Calendar,
      primary: false,
      badge: null,
    },
    {
      to: "/user/fotomap",
      label: "Fotomap",
      hint: "Jelajahi sekitar",
      icon: MapPin,
      primary: false,
      badge: null,
    },
    {
      to: "/user/scan-face",
      label: "Pindai Wajah",
      hint: "Temukan foto baru",
      icon: Scan,
      primary: false,
      badge: null,
    },
    {
      to: "/user/purchases",
      label: "Pembelian",
      hint: "Hi-Res & escrow",
      icon: ShoppingBag,
      primary: false,
      badge: needsConfirmCount > 0 ? needsConfirmCount : null,
    },
    {
      to: "/user/chat",
      label: "Pesan",
      hint: "Chat fotografer",
      icon: MessageCircle,
      primary: false,
      badge: unreadChats > 0 ? unreadChats : null,
    },
  ];

  return (
    <DashboardShell
      role="user"
      groups={USER_NAV}
      headerRight={
        <>
          <Link
            to="/user/chat"
            aria-label={unreadChats > 0 ? `${unreadChats} pesan belum dibaca` : "Pesan"}
            className="relative rounded-full border border-slate-200 p-2.5 text-slate-600 transition-colors hover:bg-slate-50"
          >
            <MessageCircle className="h-4 w-4" />
            {unreadChats > 0 && (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white" />
            )}
          </Link>
          <Link to="/user/scan-face">
            <Button size="sm" className="gap-1.5 rounded-full bg-blue-600 px-4 text-white hover:bg-blue-700">
              <Scan className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Pindai wajah</span>
            </Button>
          </Link>
        </>
      }
    >
      <div className="mx-auto w-full max-w-3xl pb-10">
        {/* Greeting — no dashboards, just the person and the next action */}
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-base font-semibold text-white">
            {firstName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">AmbilFoto</p>
            <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900">
              Halo, {firstName}
            </h1>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Foto terbaikmu ada di sini.
            </p>
          </div>
        </div>

        {needsConfirmCount > 0 && (
          <Link
            to="/user/purchases"
            className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] font-medium text-amber-900"
          >
            <span>Ada {needsConfirmCount} pembelian menunggu konfirmasi.</span>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </Link>
        )}

        {/* App-style shortcuts straight to each feature */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          {features.map((feature) => (
            <Link
              key={feature.to}
              to={feature.to}
              className={`group relative flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition-transform active:scale-[0.98] ${
                feature.primary
                  ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              <span
                className={`relative flex h-11 w-11 items-center justify-center rounded-xl ${
                  feature.primary ? "bg-white/15 text-white" : "bg-blue-50 text-blue-600"
                }`}
              >
                <feature.icon className="h-5 w-5" />
                {feature.badge !== null && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-amber-950">
                    {feature.badge}
                  </span>
                )}
              </span>
              <span className="text-[12px] font-semibold leading-tight">{feature.label}</span>
              <span className={`text-[10px] leading-tight ${feature.primary ? "text-blue-100" : "text-slate-400"}`}>
                {feature.hint}
              </span>
            </Link>
          ))}
        </div>

        {/* The point of the screen: best face matches from Ambil Foto */}
        <section className="mt-7">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-slate-900">
                <Sparkles className="h-4 w-4 text-blue-600" />
                Kecocokan terbaik
              </h2>
              <p className="mt-1 text-[12px] text-slate-500">
                Foto di menu Ambil Foto yang paling mirip dengan wajahmu.
              </p>
            </div>
            <Link
              to="/user/photos"
              className="inline-flex shrink-0 items-center gap-0.5 pb-0.5 text-[12px] font-medium text-blue-700 hover:text-blue-800"
            >
              Semua
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
              ))}
            </div>
          ) : bestMatches.length > 0 ? (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {bestMatches.map((photo) => (
                <Link
                  key={photo.photo_id}
                  to="/user/photos"
                  className="group relative block overflow-hidden rounded-xl bg-slate-100"
                >
                  <div className="relative aspect-[3/4]">
                    <AuthenticatedImage
                      src={photo.preview_url || aiService.getPreviewUrl(photo.photo_id)}
                      alt={photo.filename}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent p-2 pt-8">
                      <p className="truncate text-[10px] font-medium text-white/90">
                        {photo.event_name || "Ambil Foto"}
                      </p>
                    </div>
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800 backdrop-blur">
                      {Math.round((photo.similarity || 0) * 100)}%
                    </span>
                    {photo.is_purchased && (
                      <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                        <Download className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center">
              <Scan className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-800">Belum ada foto yang cocok</p>
              <p className="mt-1 text-xs text-slate-500">
                Pindai wajah sekali, lalu fotomu dari setiap event akan muncul di sini.
              </p>
              <Link to="/user/scan-face" className="mt-4 inline-block">
                <Button size="sm" className="gap-1.5 rounded-full bg-blue-600 px-4 text-white hover:bg-blue-700">
                  <Scan className="h-3.5 w-3.5" />
                  Pindai wajah
                </Button>
              </Link>
            </div>
          )}

          {photos.length > bestMatches.length && (
            <button
              type="button"
              onClick={() => navigate("/user/photos")}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white py-3 text-[13px] font-medium text-slate-700 active:scale-[0.99]"
            >
              <ImageIcon className="h-4 w-4" />
              Buka semua foto
            </button>
          )}
        </section>

        {upgradeStatus?.has_request && upgradeStatus.current_request && (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-start gap-3">
              {upgradeStatus.current_request.status === "pending" && (
                <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-amber-600" />
              )}
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-slate-900">
                  {upgradeStatus.current_request.status === "pending" && "Permintaan upgrade diproses"}
                  {upgradeStatus.current_request.status === "approved" && "Akun fotografer aktif"}
                  {upgradeStatus.current_request.status === "rejected" && "Permintaan upgrade ditolak"}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  {upgradeStatus.current_request.status === "pending" &&
                    "Tim kami sedang meninjau dokumenmu, biasanya 1–3 hari kerja."}
                  {upgradeStatus.current_request.status === "approved" &&
                    "Kamu sekarang bisa membuat event dan mengunggah foto."}
                  {upgradeStatus.current_request.status === "rejected" &&
                    upgradeStatus.current_request.rejection_reason}
                </p>
                <Link
                  to="/user/upgrade-status"
                  className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-blue-700"
                >
                  Lihat detail
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </section>
        )}
      </div>
    </DashboardShell>
  );
};

export default UserDashboard;
