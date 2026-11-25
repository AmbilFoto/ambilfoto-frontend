import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import DashboardShell, { DashboardNavGroup } from "@/components/layout/DashboardShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";
import { photographerService, PhotographerStats, Event, PhotographerProfile } from "@/services/api/photographer.service";
import { paymentService, PhotographerWallet } from "@/services/api/payment.service";
import { 
  Camera, 
  Calendar, 
  Image, 
  Users, 
  Download, 
  DollarSign,
  Plus,
  ArrowRight,
  TrendingUp,
  Clock,
  Wallet,
  Banknote,
  UserPlus,
  MapPin,
  AlertCircle,
  CheckCircle,
  MessageCircle,
  Images,
} from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

// Import Location Components
import LocationCompletionModal from "@/components/LocationCompletionModal";
import usePhotographerLocationCheck from "@/hooks/usePhotographerLocationCheck";

const PhotographerDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<PhotographerStats | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [wallet, setWallet] = useState<PhotographerWallet | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<PhotographerProfile | null>(null);
  // Location Check Hook
  const {
    showModal,
    profileComplete,
    loading: checkingProfile,
    locationData,
    handleModalClose,
    handleLocationComplete,
    reopenModal
  } = usePhotographerLocationCheck();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, eventsRes, walletRes, profileRes] = await Promise.all([
          photographerService.getStatistics(),
          photographerService.getMyEvents(),
          paymentService.getPhotographerWallet(),
          photographerService.getProfile()
        ]);

        if (statsRes.success && statsRes.data) {
          setStats(statsRes.data);
        }
        if (eventsRes.success && eventsRes.data) {
          setEvents(eventsRes.data);
        }
        if (walletRes.success && walletRes.data) {
          setWallet(walletRes.data.wallet);
        }
        if (profileRes.success && profileRes.data) {
          setProfile(profileRes.data);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const isLocationComplete = Boolean(
    profile?.province_id && 
    profile?.province_name && 
    profile?.city_id && 
    profile?.city_name
  );

  const recentEvents = events.slice(0, 5);

  const formatCurrency = (amount: number | string) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(numAmount || 0);
  };

  const PHOTOGRAPHER_NAV: DashboardNavGroup[] = [
    {
      label: "Ringkasan",
      items: [{ to: "/photographer/dashboard", label: "Dasbor", icon: Camera, end: true }],
    },
    {
      label: "Pekerjaan",
      items: [
        { to: "/photographer/events", label: "Acara saya", icon: Calendar },
        { to: "/photographer/events/new", label: "Buat acara", icon: Plus },
        { to: "/photographer/my-photos", label: "Foto saya", icon: Images },
        { to: "/photographer/upload", label: "Unggah foto", icon: Download },
        { to: "/photographer/fotomap", label: "Fotomap", icon: MapPin },
      ],
    },
    {
      label: "Transaksi",
      items: [
        { to: "/photographer/photosales", label: "Penjualan foto", icon: TrendingUp },
        { to: "/photographer/pending-orders", label: "Antrean Hi-Res", icon: Clock },
        { to: "/photographer/wallet", label: "Dompet", icon: Wallet },
      ],
    },
    {
      label: "Akun",
      items: [
        { to: "/photographer/chat", label: "Pesan", icon: MessageCircle },
        { to: "/photographer/profile", label: "Profil bisnis", icon: Users },
        { to: "/photographer/events/discover", label: "Jelajahi acara", icon: MapPin },
      ],
    },
  ];

  return (
    <DashboardShell
      role="photographer"
      groups={PHOTOGRAPHER_NAV}
      headerRight={
        <Link to="/photographer/events/new">
          <Button size="sm" className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700">
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Buat acara</span>
          </Button>
        </Link>
      }
    >
      <LocationCompletionModal
        open={showModal}
        onClose={handleModalClose}
        onComplete={handleLocationComplete}
      />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="dash-label">Dasbor fotografer</p>
          <h1 className="mt-2 text-[26px] font-semibold tracking-tight text-slate-900">
            Selamat datang, {user?.full_name?.split(" ")[0] || "Fotografer"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau acara, unggahan, dan pendapatan Anda di satu tempat.
          </p>
        </div>
        <Link
          to="/photographer/events"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-700 hover:text-blue-800"
        >
          Kelola acara
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Location status */}
      {!isLoading && !isLocationComplete && (
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 border-l-[3px] border-l-amber-400 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="text-[13px] font-semibold text-amber-900">Lengkapi profil lokasi Anda</p>
              <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
                Tambahkan provinsi dan kota agar klien di sekitar Anda dapat menemukan profil Anda.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            className="shrink-0 gap-1.5 bg-amber-500 text-amber-950 hover:bg-amber-400"
            onClick={reopenModal}
          >
            <MapPin className="h-3.5 w-3.5" />
            Lengkapi sekarang
          </Button>
        </div>
      )}

      {!isLoading && isLocationComplete && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate-700">
            <CheckCircle className="h-4 w-4 text-emerald-600" />
            <span className="font-medium">Lokasi terverifikasi</span>
            <span className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-1 text-slate-600">
              <MapPin className="h-3 font-normal" />
              {profile?.city_name}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-600">{profile?.province_name}</span>
          </div>
          <Link
            to="/photographer/profile"
            className="text-[13px] font-medium text-blue-700 hover:text-blue-800"
          >
            Edit lokasi
          </Link>
        </div>
      )}

      {/* Key metrics */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading ? (
          [...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)
        ) : (
          <>
            <div className="dash-card p-5">
              <div className="flex items-start justify-between">
                <p className="dash-label">Total acara</p>
                <Calendar className="h-4 w-4 text-slate-300" />
              </div>
              <p className="mt-4 dash-metric">{stats?.events?.total_events ?? events.length}</p>
              <p className="mt-2 text-xs text-slate-500">
                {stats?.events?.active_events ?? events.filter((e) => e.status === "active").length} acara
                aktif
              </p>
            </div>
            <div className="dash-card p-5">
              <div className="flex items-start justify-between">
                <p className="dash-label">Foto diunggah</p>
                <Image className="h-4 w-4 text-slate-300" />
              </div>
              <p className="mt-4 dash-metric">{stats?.photos?.total_photos || 0}</p>
              <p className="mt-2 text-xs text-slate-500">tersebar di semua acara</p>
            </div>
            <div className="dash-card p-5">
              <div className="flex items-start justify-between">
                <p className="dash-label">Wajah terdeteksi</p>
                <Users className="h-4 w-4 text-slate-300" />
              </div>
              <p className="mt-4 dash-metric">{stats?.photos?.total_faces_detected || 0}</p>
              <p className="mt-2 text-xs text-slate-500">siap dicocokkan dengan pengguna</p>
            </div>
            <div className="dash-card p-5">
              <div className="flex items-start justify-between">
                <p className="dash-label">Penjualan foto</p>
                <Download className="h-4 w-4 text-slate-300" />
              </div>
              <p className="mt-4 dash-metric">{wallet?.total_sales || 0}</p>
              <p className="mt-2 text-xs text-slate-500">transaksi berhasil</p>
            </div>
          </>
        )}
      </div>

      {/* Wallet */}
      <section className="dash-card mt-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-6 rounded-full bg-amber-400" />
              <h2 className="dash-section-title">Dompet fotografer</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">Saldo dan pencairan pendapatan Anda</p>
          </div>
          <Link
            to="/photographer/wallet"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-700 hover:text-blue-800"
          >
            Lihat detail
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-px bg-slate-100 lg:grid-cols-4">
          <div className="bg-white p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Total saldo</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">
              {formatCurrency(wallet?.balance || 0)}
            </p>
          </div>
          <div className="bg-white p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Dapat ditarik</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">
              {formatCurrency(wallet?.available_for_withdrawal || 0)}
            </p>
          </div>
          <div className="bg-white p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Total pendapatan</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">
              {formatCurrency(wallet?.total_earned || 0)}
            </p>
          </div>
          <div className="bg-white p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Tertunda</p>
            <p className="mt-2 text-lg font-semibold text-amber-700">
              {formatCurrency(wallet?.pending_withdrawal || 0)}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
          <p className="text-xs text-slate-500">Pencairan diproses pada hari kerja.</p>
          <Link to="/photographer/wallet">
            <Button size="sm" className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700">
              <Banknote className="h-3.5 w-3.5" />
              Ajukan penarikan
            </Button>
          </Link>
        </div>
      </section>

      {/* Events + menu */}
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <section className="dash-card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="dash-section-title">Acara terbaru</h2>
              <p className="mt-1 text-xs text-slate-500">Aktivitas acara Anda</p>
            </div>
            <Link
              to="/photographer/events"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-700 hover:text-blue-800"
            >
              Semua
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {isLoading ? (
              [...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-4">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-40 rounded" />
                    <Skeleton className="h-3 w-24 rounded" />
                  </div>
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
              ))
            ) : recentEvents.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Camera className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm text-slate-600">Belum ada acara</p>
                <Link
                  to="/photographer/events/new"
                  className="mt-2 inline-flex text-[13px] font-medium text-blue-700 hover:text-blue-800"
                >
                  Buat acara pertama Anda
                </Link>
              </div>
            ) : (
              recentEvents.map((event) => (
                <Link
                  key={event.id}
                  to={`/photographer/events/${event.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-slate-800">{event.event_name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {format(new Date(event.event_date), "dd MMM yyyy", { locale: id })} ·{" "}
                      {event.photo_count || 0} foto
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                      event.status === "active"
                        ? "border-blue-200 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-slate-50 text-slate-600"
                    }`}
                  >
                    {event.status === "active"
                      ? "Aktif"
                      : event.status === "completed"
                        ? "Selesai"
                        : event.status}
                  </span>
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="dash-card">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="dash-section-title">Menu cepat</h2>
          </div>
          <div className="p-2">
            {[
              { to: "/photographer/events/new", label: "Buat acara baru", icon: Plus },
              { to: "/photographer/events", label: "Lihat semua acara", icon: Calendar },
              { to: "/photographer/my-photos", label: "Foto saya", icon: Images },
              { to: "/photographer/upload", label: "Unggah foto", icon: Download },
              { to: "/photographer/fotomap", label: "Fotomap", icon: MapPin },
              { to: "/photographer/profile", label: "Edit profil bisnis", icon: Camera },
            ].map((item) => (
              <Link key={item.to} to={item.to} className="dash-row-link group">
                <span className="flex items-center gap-2.5">
                  <item.icon className="h-4 w-4 text-slate-400 group-hover:text-blue-600" />
                  {item.label}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
              </Link>
            ))}
            {!checkingProfile && !profileComplete && (
              <button
                type="button"
                onClick={reopenModal}
                className="mt-1 flex w-full items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-left text-[13px] font-medium text-amber-900 transition-colors hover:bg-amber-100"
              >
                <MapPin className="h-4 w-4" />
                <span className="flex-1">Lengkapi lokasi</span>
                <span className="rounded-full border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                  Perlu
                </span>
              </button>
            )}
            <Link
              to="/photographer/pending-orders"
              className="dash-row-link group mt-1 border-t border-slate-100 pt-2.5"
            >
              <span className="flex items-center gap-2.5">
                <Download className="h-4 w-4 text-slate-400 group-hover:text-blue-600" />
                Antrean photo Hi-Res
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
            </Link>
            <Link to="/photographer/chat" className="dash-row-link group">
              <span className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 text-slate-400 group-hover:text-blue-600" />
                Pesan & keluhan
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
            </Link>
            {user?.role === "user" && (
              <Link
                to="/user/upgrade-to-photographer"
                className="dash-row-link group text-blue-700 hover:text-blue-800"
              >
                <span className="flex items-center gap-2.5">
                  <UserPlus className="h-4 w-4" />
                  Upgrade ke fotografer
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </section>
      </div>

      {/* Secondary stats */}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <section className="dash-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="dash-section-title">Keterlibatan pengguna</h2>
            <Users className="h-4 w-4 text-slate-300" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="dash-metric">{stats?.users?.unique_users || 0}</p>
              <p className="mt-1 text-xs text-slate-500">pengguna unik tercocokkan</p>
            </div>
            <div className="border-l border-slate-100 pl-4">
              <p className="dash-metric">
                {stats?.events?.active_events ?? events.filter((event) => event.status === "active").length}
              </p>
              <p className="mt-1 text-xs text-slate-500">acara aktif</p>
            </div>
          </div>
        </section>

        <section className="dash-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="dash-section-title">Ringkasan pendapatan</h2>
            <DollarSign className="h-4 w-4 text-slate-300" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="dash-metric">{formatCurrency(wallet?.total_earned || 0)}</p>
              <p className="mt-1 text-xs text-slate-500">total pendapatan</p>
            </div>
            <div className="border-l border-slate-100 pl-4">
              <p className="dash-metric">
                {stats?.events?.completed_events ??
                  events.filter((event) => event.status === "completed").length}
              </p>
              <p className="mt-1 text-xs text-slate-500">acara selesai</p>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
};

export default PhotographerDashboard;
