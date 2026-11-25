import { ReactNode, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { ChevronDown, ExternalLink, LogOut, Menu, X } from "lucide-react";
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

export type DashboardNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
};

export type DashboardNavGroup = {
  label: string;
  items: DashboardNavItem[];
};

type Role = "user" | "photographer" | "admin";

interface DashboardShellProps {
  role: Role;
  groups: DashboardNavGroup[];
  children: ReactNode;
  headerRight?: ReactNode;
}

const ROLE_META: Record<Role, { label: string; short: string; tone: "blue" | "amber" }> = {
  user: { label: "Akun Pengguna", short: "Pengguna", tone: "blue" },
  photographer: { label: "Studio Fotografer", short: "Fotografer", tone: "blue" },
  admin: { label: "Panel Admin", short: "Admin", tone: "amber" },
};

const initials = (name?: string) =>
  (name || "AF")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

export const DashboardShell = ({ role, groups, children, headerRight }: DashboardShellProps) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const meta = ROLE_META[role];

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navigation = (
    <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            {group.label}
          </p>
          <div className="space-y-0.5">
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "group relative flex items-center gap-3 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
                    isActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full transition-opacity",
                        isActive ? "bg-blue-600 opacity-100" : "opacity-0",
                      )}
                    />
                    <item.icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0",
                        isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600",
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <div className="flex h-[72px] items-center justify-between gap-2 border-b border-slate-200 px-5">
      <Link to="/" className="flex items-center gap-2">
        <img
          src="https://res.cloudinary.com/dwyi4d3rq/image/upload/v1765171746/ambilfoto-logo_hvn8s2.png"
          alt="AmbilFoto"
          className="h-12 w-auto"
        />
      </Link>
      <button
        type="button"
        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        onClick={() => setMobileOpen(false)}
        aria-label="Tutup menu"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-slate-200 bg-white lg:flex">
        {brand}
        {navigation}
        <div className="border-t border-slate-200 p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-1 py-1">
            <span
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                meta.tone === "amber" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-700",
              )}
            >
              {initials(user?.full_name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-slate-900">
                {user?.full_name || "Pengguna"}
              </p>
              <p className="truncate text-[11px] text-slate-500">{meta.label}</p>
            </div>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-white shadow-xl">
            {brand}
            {navigation}
            <div className="border-t border-slate-200 p-3">
              <Link
                to="/"
                className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Lihat situs publik
              </Link>
            </div>
          </aside>
        </div>
      )}

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-sm sm:flex">
              <span className="text-slate-400">AmbilFoto</span>
              <span className="text-slate-300">/</span>
              <span className="font-medium text-slate-900">{meta.short}</span>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:hidden",
                meta.tone === "amber"
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-blue-200 bg-blue-50 text-blue-700",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  meta.tone === "amber" ? "bg-amber-500" : "bg-blue-500",
                )}
              />
              {meta.short}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {headerRight}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-2.5 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold",
                      meta.tone === "amber"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-100 text-blue-700",
                    )}
                  >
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
                  <Link to="/" className="cursor-pointer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Situs publik
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1180px] px-4 py-7 md:px-8 md:py-10">{children}</main>
      </div>
    </div>
  );
};

export default DashboardShell;
