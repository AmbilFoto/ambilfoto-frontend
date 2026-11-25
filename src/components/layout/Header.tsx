import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { ChevronDown, ExternalLink, LogOut, Menu, Settings, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string };

const initials = (name?: string) =>
  (name || "AF")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

export const Header = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.role === "admin" || pathname.startsWith("/admin");
  const isPhotographer = user?.role === "photographer";
  const inApp = /^\/(user|photographer|admin)(\/|$)/.test(pathname);

  const dashboardLink = isAdmin
    ? "/admin/dashboard"
    : isPhotographer
      ? "/photographer/dashboard"
      : "/user/dashboard";

  const publicNavLinks: NavItem[] = [
    { to: "/features", label: "Fitur" },
    { to: "/pricing", label: "Harga AI" },
    { to: "/about", label: "Tentang" },
    { to: "/contact", label: "Kontak" },
  ];

  const appNav: NavItem[] = isAdmin
    ? [
        { to: "/admin/dashboard", label: "Dasbor" },
        { to: "/admin/users", label: "Pengguna" },
        { to: "/admin/events", label: "Acara" },
        { to: "/admin/revenue", label: "Pendapatan" },
      ]
    : isPhotographer
      ? [
          { to: "/photographer/dashboard", label: "Dasbor" },
          { to: "/photographer/events", label: "Acara" },
          { to: "/photographer/my-photos", label: "Foto" },
          { to: "/photographer/wallet", label: "Dompet" },
        ]
      : [
          { to: "/user/dashboard", label: "Dasbor" },
          { to: "/user/photos", label: "Foto saya" },
          { to: "/user/events", label: "Event" },
          // HIDDEN: FotoPoin wallet
          // { to: "/user/wallet", label: "Dompet" },
        ];

  const navLinks = isAuthenticated && inApp ? appNav : publicNavLinks;

  const isActive = (to: string) => pathname === to || pathname.startsWith(to + "/");

  // Logo adalah gambar persegi dengan wordmark di dalamnya, jadi butuh tinggi
  // lebih besar di halaman publik agar teksnya tetap terbaca.
  const barHeightClass = inApp ? "h-[72px]" : "h-20 sm:h-24";
  const logoClass = inApp ? "h-11 w-auto sm:h-12" : "h-16 w-auto sm:h-20";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const accountLink = isAdmin
    ? "/admin/settings"
    : isPhotographer
      ? "/photographer/profile"
      : "/user/profile";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <div className={cn("mx-auto flex w-full max-w-[1400px] items-center justify-between gap-6 px-4 md:px-8", barHeightClass)}>
        <div className="flex min-w-0 items-center gap-7">
          <Link
            to={isAuthenticated ? dashboardLink : "/"}
            className="flex shrink-0 items-center transition-opacity hover:opacity-80"
          >
            <img
              src="https://res.cloudinary.com/dwyi4d3rq/image/upload/v1765171746/ambilfoto-logo_hvn8s2.png"
              alt="AmbilFoto"
              className={logoClass}
            />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                  isActive(item.to)
                    ? "bg-slate-100 text-slate-900"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isAuthenticated ? (
            <>
              {isAdmin && (
                <span className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  Admin
                </span>
              )}
              {!isAdmin && !inApp && (
                <Link
                  to={dashboardLink}
                  className="hidden text-[13px] font-medium text-slate-600 transition-colors hover:text-slate-900 sm:block"
                >
                  Dasbor
                </Link>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-2.5 transition-colors hover:border-slate-300 hover:bg-slate-50"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-[11px] font-semibold text-blue-700">
                      {initials(user?.full_name)}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="truncate text-sm font-medium text-slate-900">
                      {user?.full_name || "Pengguna"}
                    </p>
                    <p className="truncate text-xs font-normal text-slate-500">{user?.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to={dashboardLink} className="cursor-pointer">
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Dasbor
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={accountLink} className="cursor-pointer">
                      <Settings className="mr-2 h-4 w-4" />
                      Pengaturan akun
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Keluar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <div className="hidden items-center gap-2 md:flex">
                <Link to="/login">
                  <span className="inline-flex h-9 items-center rounded-lg px-3 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900">
                    Masuk
                  </span>
                </Link>
                <Link to="/register">
                  <span className="inline-flex h-9 items-center rounded-lg bg-blue-600 px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-blue-700">
                    Daftar
                  </span>
                </Link>
              </div>
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 md:hidden"
                onClick={() => setMobileOpen((open) => !open)}
                aria-label="Buka menu"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col">
            {publicNavLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="border-b border-slate-100 py-2.5 text-sm text-slate-700 last:border-0"
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link to="/login" onClick={() => setMobileOpen(false)}>
              <span className="flex h-10 items-center justify-center rounded-lg border border-slate-200 text-sm font-medium text-slate-700">
                Masuk
              </span>
            </Link>
            <Link to="/register" onClick={() => setMobileOpen(false)}>
              <span className="flex h-10 items-center justify-center rounded-lg bg-blue-600 text-sm font-medium text-white">
                Daftar
              </span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
