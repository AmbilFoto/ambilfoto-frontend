import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, Camera, Image, Download, DollarSign, Activity, 
  Server, Database, AlertCircle, CheckCircle, RefreshCw,
  TrendingUp, Calendar, Eye, Wallet, Banknote, Settings, CreditCard, ArrowRight,
  Coins, ShoppingCart, Percent, Briefcase, UserCheck, BarChart3, FileText, 
  Clock, MessageCircle
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { adminService, DashboardStats } from '@/services/api/admin.service';
import { paymentService, WalletStatistics, WithdrawalAnalytics } from '@/services/api/payment.service';
import { toast } from 'sonner';
import DashboardShell, { DashboardNavGroup } from '@/components/layout/DashboardShell';

// Revenue data interface matching the API response
interface RevenueData {
  period: string;
  summary?: {
    total_platform_revenue: string;
    total_transactions: number;
    avg_transaction: number;
    point_topup_revenue: string;
    photo_platform_fee: number;
    api_token_revenue: number;
    photo_gross_sales: number;
    photographer_earnings_total: number;
    unique_buyers: number;
  };
  revenue_sources?: {
    point_topup?: { amount: string; percentage: string };
    photo_platform_fee?: { amount: number; percentage: string };
    api_token?: { amount: number; percentage: string };
  };
}

const AdminDashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [walletStats, setWalletStats] = useState<WalletStatistics | null>(null);
  const [withdrawalStats, setWithdrawalStats] = useState<WithdrawalAnalytics | null>(null);
  const [revenueData, setRevenueData] = useState<RevenueData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const [dashboardRes, walletRes, withdrawalRes, revenueRes] = await Promise.all([
        adminService.getDashboardStats(),
        paymentService.getWalletStatistics(),
        paymentService.getWithdrawalAnalytics(),
        adminService.getRevenueAnalytics({ period: '30d' })
      ]);
      
      if (dashboardRes.success) {
        setStats(dashboardRes.data);
      }
      if (walletRes.success && walletRes.data) {
        setWalletStats(walletRes.data);
      }
      if (withdrawalRes.success && withdrawalRes.data) {
        setWithdrawalStats(withdrawalRes.data);
      }
      if (revenueRes.success && revenueRes.data) {
        setRevenueData(revenueRes.data);
      }
    } catch (error) {
      toast.error('Gagal memuat statistik dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('id-ID').format(num || 0);
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(num || 0);
  };

  const ADMIN_NAV: DashboardNavGroup[] = [
    {
      label: "Ringkasan",
      items: [
        { to: "/admin/dashboard", label: "Dasbor", icon: Activity, end: true },
        { to: "/admin/photographer-statistics", label: "Statistik fotografer", icon: BarChart3 },
      ],
    },
    {
      label: "Operasional",
      items: [
        { to: "/admin/users", label: "Pengguna", icon: Users },
        { to: "/admin/photographer-requests", label: "Pengajuan fotografer", icon: Briefcase },
        { to: "/admin/events", label: "Acara", icon: Camera },
        { to: "/admin/downloads", label: "Unduhan", icon: Download },
        { to: "/admin/chat-management", label: "Keluhan & pesan", icon: MessageCircle },
      ],
    },
    {
      label: "Keuangan",
      items: [
        { to: "/admin/revenue", label: "Pendapatan", icon: DollarSign },
        { to: "/admin/withdrawals", label: "Penarikan", icon: Banknote },
        { to: "/admin/hires-analytics", label: "Analitik HiRes", icon: TrendingUp },
      ],
    },
    {
      label: "Sistem",
      items: [
        { to: "/admin/dropbox-import", label: "Import Dropbox", icon: Database },
        { to: "/admin/logs", label: "Log aktivitas", icon: FileText },
        { to: "/admin/storage", label: "Penyimpanan", icon: Server },
        { to: "/admin/settings", label: "Pengaturan", icon: Settings },
      ],
    },
  ];

  const statusPill = (ok: boolean, okText: string, failText: string) => (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
        ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-rose-200 bg-rose-50 text-rose-700"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-emerald-500" : "bg-rose-500"}`} />
      {ok ? okText : failText}
    </span>
  );

  if (loading) {
    return (
      <DashboardShell role="admin" groups={ADMIN_NAV}>
        <div className="space-y-3">
          <Skeleton className="h-9 w-56 rounded-lg" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      role="admin"
      groups={ADMIN_NAV}
      headerRight={
        <Button
          onClick={fetchStats}
          variant="outline"
          size="sm"
          className="gap-1.5 border-slate-200 text-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Perbarui</span>
        </Button>
      }
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Dasbor Admin</h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan operasional AmbilFoto — pengguna, acara, foto, dan pendapatan.
          </p>
        </div>
        <Link
          to="/admin/revenue"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-blue-700 hover:text-blue-800"
        >
          Laporan pendapatan
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Key metrics */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="dash-card p-5">
          <div className="flex items-start justify-between">
            <p className="dash-label">Total pengguna</p>
            <Users className="h-4 w-4 text-slate-300" />
          </div>
          <p className="mt-4 dash-metric">{formatNumber(stats?.users?.total_users || 0)}</p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <TrendingUp className="h-3 w-3 text-emerald-600" />
            <span className="font-medium text-emerald-700">
              +{stats?.users?.today_registrations || 0}
            </span>
            hari ini
          </p>
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {stats?.users?.regular_users || 0} pengguna · {stats?.users?.photographers || 0} fotografer
          </p>
        </div>

        <div className="dash-card p-5">
          <div className="flex items-start justify-between">
            <p className="dash-label">Total acara</p>
            <Camera className="h-4 w-4 text-slate-300" />
          </div>
          <p className="mt-4 dash-metric">{formatNumber(stats?.events?.total_events || 0)}</p>
          <p className="mt-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{stats?.events?.active_events || 0}</span> acara
            aktif
          </p>
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {stats?.events?.public_events || 0} publik · {stats?.events?.private_events || 0} privat
          </p>
        </div>

        <div className="dash-card p-5">
          <div className="flex items-start justify-between">
            <p className="dash-label">Total foto</p>
            <Image className="h-4 w-4 text-slate-300" />
          </div>
          <p className="mt-4 dash-metric">{formatNumber(stats?.photos?.total_photos || 0)}</p>
          <p className="mt-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">+{stats?.photos?.today_uploads || 0}</span>{" "}
            diunggah hari ini
          </p>
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {formatNumber(stats?.photos?.total_faces_detected || 0)} wajah terdeteksi
          </p>
        </div>

        <div className="dash-card p-5">
          <div className="flex items-start justify-between">
            <p className="dash-label">Pendapatan · 30 hari</p>
            <DollarSign className="h-4 w-4 text-slate-300" />
          </div>
          <p className="mt-4 dash-metric">
            {formatCurrency(parseFloat(revenueData?.summary?.total_platform_revenue || "0"))}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">
              {revenueData?.summary?.total_transactions || 0}
            </span>{" "}
            transaksi
          </p>
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {revenueData?.summary?.unique_buyers || 0} pembeli unik
          </p>
        </div>
      </div>

      {/* Revenue + system health */}
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <section className="dash-card overflow-hidden lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-6 rounded-full bg-amber-400" />
                <h2 className="dash-section-title">Rincian pendapatan</h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">30 hari terakhir · semua sumber</p>
            </div>
            <Link to="/admin/revenue">
              <Button variant="ghost" size="sm" className="gap-1 text-slate-600 hover:text-slate-900">
                Detail
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-px bg-slate-100">
            <div className="bg-white p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">
                Penjualan foto
              </p>
              <p className="mt-2 text-lg font-semibold tracking-tight text-slate-900">
                {formatCurrency(revenueData?.summary?.photo_gross_sales || 0)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Biaya platform {formatCurrency(revenueData?.summary?.photo_platform_fee || 0)}
              </p>
            </div>
            <div className="bg-white p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">
                Token API
              </p>
              <p className="mt-2 text-lg font-semibold tracking-tight text-slate-900">
                {formatCurrency(revenueData?.summary?.api_token_revenue || 0)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {revenueData?.revenue_sources?.api_token?.percentage || "0"}% dari total
              </p>
            </div>
            <div className="bg-white p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">
                Rata-rata transaksi
              </p>
              <p className="mt-2 text-lg font-semibold tracking-tight text-slate-900">
                {formatCurrency(revenueData?.summary?.avg_transaction || 0)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {revenueData?.summary?.total_transactions || 0} transaksi tercatat
              </p>
            </div>
            <div className="bg-white p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">
                Pendapatan fotografer
              </p>
              <p className="mt-2 text-lg font-semibold tracking-tight text-amber-700">
                {formatCurrency(revenueData?.summary?.photographer_earnings_total || 0)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">dibayarkan ke fotografer</p>
            </div>
          </div>
        </section>

        <section className="dash-card">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="dash-section-title">Status sistem</h2>
            <p className="mt-1 text-xs text-slate-500">Diperiksa saat halaman dimuat</p>
          </div>
          <div className="divide-y divide-slate-100">
            <div className="flex items-center justify-between gap-2 px-5 py-4">
              <span className="flex items-center gap-2 text-sm text-slate-700">
                <Database className="h-4 w-4 text-slate-400" />
                Basis data
              </span>
              {statusPill(stats?.system_health?.database === "OK", "Normal", "Error")}
            </div>
            <div className="flex items-center justify-between gap-2 px-5 py-4">
              <span className="flex items-center gap-2 text-sm text-slate-700">
                <Server className="h-4 w-4 text-slate-400" />
                Server AI
              </span>
              {statusPill(
                stats?.system_health?.ai_server === "OK",
 "Normal",
                stats?.system_health?.ai_server || "Tidak tersedia",
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-px border-t border-slate-100 bg-slate-100">
            <div className="bg-white px-5 py-4">
              <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Pencocokan wajah</p>
              <p className="mt-1.5 text-lg font-semibold text-slate-900">
                {formatNumber(stats?.matches?.total_matches || 0)}
              </p>
              <p className="text-[11px] text-slate-500">
                akurasi {((stats?.matches?.avg_confidence || 0) * 100).toFixed(1)}%
              </p>
            </div>
            <div className="bg-white px-5 py-4">
              <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Kunci API</p>
              <p className="mt-1.5 text-lg font-semibold text-slate-900">
                {formatNumber(stats?.api_keys?.total_api_keys || 0)}
              </p>
              <p className="text-[11px] text-slate-500">{stats?.api_keys?.active_keys || 0} aktif</p>
            </div>
          </div>
        </section>
      </div>

      {/* Wallet & withdrawals */}
      <section className="dash-card mt-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="dash-section-title">Dompet & penarikan</h2>
            <p className="mt-1 text-xs text-slate-500">Saldo fotografer dan antrean pencairan</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/withdrawals">
              <Button variant="outline" size="sm" className="gap-1.5 border-slate-200 text-slate-700">
                <Banknote className="h-3.5 w-3.5" />
                Kelola penarikan
              </Button>
            </Link>
            <Link to="/admin/settings">
              <Button variant="ghost" size="sm" className="gap-1.5 text-slate-600">
                <Settings className="h-3.5 w-3.5" />
                Pengaturan
              </Button>
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-px bg-slate-100 lg:grid-cols-4">
          <div className="bg-white p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Saldo fotografer</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">
              {formatCurrency(walletStats?.photographer_wallets?.total_balance || 0)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {walletStats?.photographer_wallets?.total_wallets || 0} fotografer
            </p>
          </div>
          <div className="bg-white p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Penarikan tertunda</p>
            <p className="mt-2 text-lg font-semibold text-amber-700">
              {formatCurrency(withdrawalStats?.summary?.pending_amount || 0)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {withdrawalStats?.summary?.pending_count || 0} permintaan
            </p>
          </div>
          <div className="bg-white p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">
              Disetujui, belum dibayar
            </p>
            <p className="mt-2 text-lg font-semibold text-slate-900">
              {formatCurrency(withdrawalStats?.summary?.approved_amount || 0)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {withdrawalStats?.summary?.approved_count || 0} disetujui
            </p>
          </div>
          <div className="bg-white p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Total ditarik</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">
              {formatCurrency(withdrawalStats?.summary?.paid_amount || 0)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {withdrawalStats?.summary?.paid_count || 0} pembayaran
            </p>
          </div>
        </div>
        {(withdrawalStats?.summary?.pending_count || 0) > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-100 bg-amber-50/60 px-5 py-3">
            <div className="flex items-center gap-2 text-sm text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
              {withdrawalStats?.summary?.pending_count} permintaan penarikan menunggu persetujuan
            </div>
            <Link to="/admin/withdrawals">
              <Button size="sm" variant="outline" className="gap-1 border-amber-300 bg-white text-amber-900 hover:bg-amber-100">
                Tinjau
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        )}
      </section>

      {/* Shortcuts + tools */}
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <section className="dash-card lg:col-span-2">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="dash-section-title">Pintasan</h2>
          </div>
          <div className="grid gap-1 p-3 sm:grid-cols-2">
            {[
              { to: "/admin/users", label: "Pengguna", note: "Kelola akun & peran", icon: Users },
              { to: "/admin/photographer-requests", label: "Pengajuan fotografer", note: "Tinjau dokumen", icon: Briefcase },
              { to: "/admin/photographer-statistics", label: "Statistik fotografer", note: "Performa & kontribusi", icon: BarChart3 },
              { to: "/admin/events", label: "Acara", note: "Semua event terdaftar", icon: Calendar },
              { to: "/admin/downloads", label: "Unduhan", note: "Riwayat unduhan foto", icon: Download },
              { to: "/admin/chat-management", label: "Keluhan & pesan", note: "Percakapan pengguna", icon: MessageCircle },
              { to: "/admin/logs", label: "Log aktivitas", note: "Jejak audit sistem", icon: FileText },
              { to: "/admin/settings", label: "Pengaturan", note: "Konfigurasi platform", icon: Settings },
            ].map((item) => (
              <Link key={item.to} to={item.to} className="dash-row-link group px-3">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 transition-colors group-hover:bg-blue-50 group-hover:text-blue-600">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium text-slate-800">
                      {item.label}
                    </span>
                    <span className="block truncate text-[11px] font-normal text-slate-500">
                      {item.note}
                    </span>
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-slate-500" />
              </Link>
            ))}
          </div>
        </section>

        <section className="dash-card">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="dash-section-title">Alat lanjutan</h2>
            <p className="mt-1 text-xs text-slate-500">Untuk operasi foto berskala besar</p>
          </div>
          <div className="divide-y divide-slate-100">
            <Link to="/admin/dropbox-import" className="group block px-5 py-4 hover:bg-slate-50">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-medium text-slate-800">
                  <Database className="h-4 w-4 text-slate-400" />
                  Import Dropbox B2B
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
              </div>
              <p className="mt-1 text-xs text-slate-500">Impor foto massal untuk klien korporat.</p>
            </Link>
            <Link to="/admin/hires-analytics" className="group block px-5 py-4 hover:bg-slate-50">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-medium text-slate-800">
                  <TrendingUp className="h-4 w-4 text-slate-400" />
                  Analitik HiRes
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
              </div>
              <p className="mt-1 text-xs text-slate-500">Pantau penjualan foto resolusi tinggi.</p>
            </Link>
            <div className="px-5 py-4">
              <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Token terpakai</p>
              <p className="mt-1.5 text-lg font-semibold text-slate-900">
                {formatNumber(stats?.api_keys?.total_tokens_used || 0)}
              </p>
              <p className="text-[11px] text-slate-500">
                pendapatan token {formatCurrency(stats?.tokens?.total_revenue || 0)}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Recent activity */}
      <section className="dash-card mt-3 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="dash-section-title">Aktivitas terbaru</h2>
            <p className="mt-1 text-xs text-slate-500">24 jam terakhir</p>
          </div>
          <Link to="/admin/logs" className="text-[13px] font-medium text-blue-700 hover:text-blue-800">
            Lihat log
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {stats?.recent_activity?.map((activity, index) => (
            <div key={index} className="flex items-center justify-between px-5 py-3">
              <span className="flex items-center gap-2.5 text-[13px] text-slate-700">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                {activity.action}
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {activity.count}×
              </span>
            </div>
          ))}
          {(!stats?.recent_activity || stats.recent_activity.length === 0) && (
            <p className="px-5 py-8 text-center text-sm text-slate-500">Tidak ada aktivitas terbaru</p>
          )}
        </div>
      </section>
    </DashboardShell>
  );
};

export default AdminDashboard;
