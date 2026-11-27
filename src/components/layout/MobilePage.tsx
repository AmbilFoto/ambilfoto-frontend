import { ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { ArrowLeft, Calendar, Home, Image as ImageIcon, MessageCircle, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobilePageProps {
  title: string;
  subtitle?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  backTo?: string;
  hideBack?: boolean;
}

export const MOBILE_TABS = [
  { to: "/user/dashboard", label: "Beranda", icon: Home },
  { to: "/user/photos", label: "Foto", icon: ImageIcon },
  { to: "/user/events", label: "Event", icon: Calendar },
  { to: "/user/chat", label: "Pesan", icon: MessageCircle },
  { to: "/user/purchases", label: "Beli", icon: ShoppingBag },
];

/**
 * App-style page shell for the buyer area: a compact sticky app bar, a single
 * phone-width column and room at the bottom for thumb reach. Used by Ambil
 * Foto, Event, Fotomap, Pembelian and Pesan so every menu feels like one app.
 */
const MobilePage = ({
  title,
  subtitle,
  right,
  children,
  className,
  contentClassName,
  backTo,
  hideBack,
}: MobilePageProps) => {
  const navigate = useNavigate();

  return (
    <div className={cn("min-h-screen bg-slate-50", className)}>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-14 w-full max-w-lg items-center gap-1.5 px-2 py-2">
          {!hideBack && (
            <button
              type="button"
              aria-label="Kembali"
              onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div className="min-w-0 flex-1 px-1">
            <h1 className="truncate text-[16px] font-semibold leading-tight text-slate-900">{title}</h1>
            {subtitle ? (
              <div className="truncate text-[11px] leading-tight text-slate-500">{subtitle}</div>
            ) : null}
          </div>
          {right ? <div className="flex shrink-0 items-center gap-1">{right}</div> : null}
        </div>
      </header>
      <main
        className={cn(
          "mx-auto w-full max-w-lg px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4",
          contentClassName,
        )}
      >
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-lg items-stretch justify-between px-2 pb-[env(safe-area-inset-bottom)]">
          {MOBILE_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium transition-colors ${
                  isActive ? "text-blue-600" : "text-slate-400"
                }`
              }
            >
              <tab.icon className="h-5 w-5" />
              {tab.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default MobilePage;
