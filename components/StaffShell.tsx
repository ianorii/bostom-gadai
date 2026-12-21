// Kerangka navigasi operasional staf (sidebar merah tetap, drawer mobile, dan top bar dari sesi database).
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

interface StaffInfo {
  staffId: number;
  outletId: number;
  username: string;
  fullName: string;
  role: string;
  outletName: string;
  lastLoginAt: string | null;
}

interface StaffShellProps {
  children: ReactNode;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "--";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatLoginTime(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function StaffShell({ children }: StaffShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [staff, setStaff] = useState<StaffInfo | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { staff?: StaffInfo | null } | null) => {
        if (!active) return;
        setStaff(data?.staff ?? null);
      })
      .catch(() => {
        if (active) setStaff(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/");
  };

  const navLinkClass = (href: string) =>
    pathname === href
      ? "flex items-center gap-md px-md py-sm rounded-md bg-[#F9B826] text-[#1C1917] font-semibold"
      : "flex items-center gap-md px-md py-sm rounded-md text-white/85 hover:bg-[#A91E1E] hover:text-white transition-colors duration-state-change";

  const sidebarContent = (onNavigate?: () => void) => (
    <div className="flex flex-col justify-between h-full p-lg bg-[#C62828] text-white">
      <div className="flex flex-col gap-xl">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 px-sm py-xs group"
        >
          <span className="w-8 h-8 rounded-lg bg-[#F9B826] text-[#1C1917] flex items-center justify-center font-display font-bold text-sm shrink-0">
            BG
          </span>
          <span className="font-headline text-headline-md text-white whitespace-nowrap">
            Bostom <span className="text-[#F9B826]">Gadai</span>
          </span>
        </Link>

        <nav aria-label="Menu operasional" className="flex flex-col gap-lg">
          <div className="flex flex-col gap-xs">
            <Link
              href="/dashboard"
              onClick={onNavigate}
              className={navLinkClass("/dashboard")}
            >
              <span className="material-symbols-outlined text-title-md">
                dashboard
              </span>
              <span className="font-label text-label-lg">Dashboard</span>
            </Link>
          </div>

          <div className="flex flex-col gap-xs">
            <span className="font-label text-label-sm text-white/60 px-md">
              GADAI
            </span>
            <Link
              href="/cek-pinjaman"
              onClick={onNavigate}
              className={navLinkClass("/cek-pinjaman")}
            >
              <span className="material-symbols-outlined text-title-md">
                fact_check
              </span>
              <span className="font-label text-label-lg">Cek Pinjaman</span>
            </Link>
            <Link
              href="/gadai-baru"
              onClick={onNavigate}
              className={navLinkClass("/gadai-baru")}
            >
              <span className="material-symbols-outlined text-title-md">
                add_circle
              </span>
              <span className="font-label text-label-lg">Gadai Baru</span>
            </Link>
          </div>

          <div className="flex flex-col gap-xs">
            <span className="font-label text-label-sm text-white/60 px-md">
              LAYANAN
            </span>
            <Link
              href="/pengaduan"
              onClick={onNavigate}
              className={navLinkClass("/pengaduan")}
            >
              <span className="material-symbols-outlined text-title-md">
                support_agent
              </span>
              <span className="font-label text-label-lg">Pengaduan</span>
            </Link>
          </div>
        </nav>
      </div>

      <div className="pt-lg border-t border-white/20">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            handleLogout();
          }}
          className="w-full flex items-center gap-md px-md py-sm rounded-md text-white/85 hover:bg-[#A91E1E] hover:text-white transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-title-md">
            logout
          </span>
          <span className="font-label text-label-lg">Keluar</span>
        </button>
      </div>
    </div>
  );

  const outletDisplay = staff?.outletName ?? "Belum login";
  const staffDisplay = staff?.fullName ?? "Staf";
  const lastLoginDisplay = formatLoginTime(staff?.lastLoginAt ?? null);

  return (
    <div className="min-h-screen flex bg-[#FAF9F6] text-[#1C1917] font-body antialiased overflow-x-clip">
      {/* Fixed sidebar keeps the brand rail edge-to-edge regardless of scroll depth. */}
      <aside className="hidden lg:flex w-60 bg-[#C62828] flex-col fixed inset-y-0 left-0 z-40">
        {sidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <div
            className="fixed inset-0 bg-[#1C1917]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-[#C62828] h-full z-10 shadow-xl">
            {sidebarContent(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-60 min-h-screen bg-[#FAF9F6]">
        {/* Static outlet label in the top bar; populated from the active staff session. */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b-2 border-[#F9B826] px-4 sm:px-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-md min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu"
              className="lg:hidden w-9 h-9 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container shrink-0"
            >
              <span className="material-symbols-outlined text-title-md">
                menu
              </span>
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-title-md text-[#C62828] shrink-0 hidden sm:inline-block">
                store
              </span>
              <span className="font-label text-sm sm:text-label-lg text-[#1C1917] truncate">
                {outletDisplay}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-lg shrink-0">
            {lastLoginDisplay && (
              <span className="font-body text-body-sm text-[#57534E] hidden xl:inline">
                Login terakhir: {lastLoginDisplay}
              </span>
            )}
            <div className="flex items-center gap-2 px-2 sm:px-md py-xs rounded-full bg-[#F5F4F0] border border-[#E7E5E4]">
              <span className="w-7 h-7 rounded-full bg-[#C62828] text-white flex items-center justify-center font-label text-label-md shrink-0">
                {staff ? getInitials(staff.fullName) : "--"}
              </span>
              <span className="font-label text-label-lg text-[#1C1917] hidden sm:inline">
                {staffDisplay}
              </span>
            </div>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
