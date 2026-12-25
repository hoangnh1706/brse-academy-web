"use client";
import { useTranslation } from "@/i18n/locale";

import * as React from "react";
import Link from "next/link";
import { Flame, Zap, Menu } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/store/useAuthStore";

import { usePathname } from "next/navigation";
import { topics, Topic, extra, groups, pathFor } from "@/academy/nav";
import { gamificationService } from "@/services/gamificationService";
import { Brand } from "./Brand";
import { Sidebar } from "./Sidebar";

export function Navbar() {
  const tr = useTranslation();

  const path = usePathname();
  const menu = React.useRef<HTMLDialogElement>(null);
  const { user, logout } = useAuthStore();
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [stats, setStats] = React.useState(() => ({
    streak: user?.streak || 0,
    xp: user?.xp || 0,
  }));
  const mounted = React.useSyncExternalStore(
    useAuthStore.subscribe,
    () => true,
    () => false,
  );

  React.useEffect(() => {
    if (!user) return;
    const sync = () =>
      gamificationService
        .getStats()
        .then((s) => setStats({ streak: s.streak_count, xp: s.total_xp }))
        .catch(() => {});
    void sync();
    window.addEventListener("brse-xp", sync);
    return () => window.removeEventListener("brse-xp", sync);
  }, [user, path]);
  const handleLogout = () => {
    logout();
    window.location.href = "/";
  };

  if (!mounted) {
    return (
      <header className="station-top sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-2 border-b border-border bg-background/80 backdrop-blur-md px-3 sm:gap-x-6 sm:px-6 lg:px-8">
        <div className="flex flex-1"></div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-2 border-b border-border bg-background/80 backdrop-blur-md px-3 sm:gap-x-6 sm:px-6 lg:px-8">
      {/* Mobile Menu Button - visible only on small screens */}
      <Button
        onClick={() => menu.current?.showModal()}
        variant="ghost"
        size="icon"
        className="-m-2.5 p-2.5 lg:hidden rounded-full"
      >
        <span className="sr-only">{tr("Mở menu học tập")}</span>
        <Menu className="h-6 w-6 text-foreground" aria-hidden="true" />
      </Button>

      <dialog
        ref={menu}
        aria-label={tr("Menu học tập")}
        className="m-0 h-dvh max-h-dvh bg-card text-foreground backdrop:bg-black/40"
        onClick={(e) => {
          if (e.target === e.currentTarget) menu.current?.close();
        }}
      >
        <button
          type="button"
          className="absolute z-10 right-3 top-3 h-10 w-10 text-2xl"
          aria-label={tr("Đóng menu")}
          onClick={() => menu.current?.close()}
        >
          ×
        </button>
        <Sidebar mobile onNavigate={() => menu.current?.close()} />
      </dialog>
      {path !== "/dashboard" && (
        <div className="h-6 w-px bg-border lg:hidden" aria-hidden="true" />
      )}

      <div className="flex flex-1 min-w-0 gap-x-1 sm:gap-x-4 self-stretch lg:gap-x-6">
        <div className="flex flex-1 items-center font-semibold text-sm min-w-0">
          {path === "/dashboard" && (
            <div className="mobile-brand lg:hidden">
              <Brand />
            </div>
          )}
          <span
            className={path === "/dashboard" ? "hidden lg:flex items-center gap-1.5" : "flex items-center gap-1.5 truncate"}
          >
            {(() => {
              const pageLabel = tr(
                extra[path] ||
                  (path.startsWith("/specs/")
                    ? "Đọc Spec"
                    : topics[path.split("/")[2] as Topic]) ||
                  (path === "/dashboard"
                    ? "Tổng quan"
                    : path === "/admin"
                      ? "Quản trị hệ thống"
                      : path === "/study/kaiwa"
                        ? "Kaiwa 15m"
                        : "BrSEgo"),
              );
              const parent = groups.find(
                (g) =>
                  g.items?.some((id) => {
                    const target = pathFor(id);
                    return path === target || path.startsWith(target + "/");
                  }) ||
                  (path === "/study/flashcards" && g.title === "Ôn tập") ||
                  (path === "/study/quiz" && g.title === "Ôn tập") ||
                  (path === "/quiz" && g.title === "Ôn tập") ||
                  (path === "/learn/it" && g.title === "BrSE") ||
                  (path === "/learn/widget" && g.title === "Ôn tập"),
              );
              if (!parent) return <span>{pageLabel}</span>;
              return (
                <>
                  <span className="text-foreground/55 font-medium hidden sm:inline">
                    {tr(parent.title)}
                  </span>
                  <span className="text-foreground/35 hidden sm:inline">›</span>
                  <span className="truncate">{pageLabel}</span>
                </>
              );
            })()}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-x-1 text-sm sm:text-base sm:gap-x-4 lg:gap-x-6">
          <>
            {/* Gamification Stats: Streak */}
            <div className="flex items-center gap-0.5 sm:gap-1.5 font-bold text-danger">
              <Flame className="h-5 w-5 fill-danger" />
              <span>{stats.streak}</span>
            </div>

            {/* Gamification Stats: XP */}
            <div className="flex items-center gap-0.5 sm:gap-1.5 font-bold text-warning">
              <Zap className="h-5 w-5 fill-warning" />
              <span>{stats.xp}</span>
            </div>

            {/* Separator */}
            <div
              className="hidden lg:block lg:h-6 lg:w-px lg:bg-border"
              aria-hidden="true"
            />

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                className="-m-1.5 flex items-center p-1.5 focus:outline-none"
                onClick={() => setDropdownOpen(!dropdownOpen)}
              >
                <span className="sr-only">{tr("Open user menu")}</span>
                <div className="h-8 w-8 rounded-full bg-border flex items-center justify-center hover:ring-2 hover:ring-primary transition-all">
                  <span className="text-sm font-bold">
                    {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                  </span>
                </div>
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-xl bg-card border-2 border-border py-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none animate-in fade-in slide-in-from-top-2">
                  <div className="px-4 py-3 border-b border-border">
                    <p className="text-sm font-bold truncate">
                      {user?.name || tr("User")}
                    </p>
                    <p className="text-xs text-foreground/70 truncate">
                      {user?.email || "N/A"}
                    </p>
                  </div>
                  <div className="px-1 py-1">
                    <Link
                      href="/learn/settings"
                      onClick={() => setDropdownOpen(false)}
                      className="w-full text-left flex items-center gap-2 px-3 py-2 text-sm text-foreground/80 hover:text-foreground hover:bg-secondary/50 rounded-lg transition-colors"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                      {tr("Cài đặt tài khoản")}
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left flex items-center gap-2 px-3 py-2 text-sm text-danger hover:bg-danger/10 rounded-lg font-bold transition-colors mt-1"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" x2="9" y1="12" y2="12" />
                      </svg>
                      {tr("Đăng xuất")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        </div>
      </div>
    </header>
  );
}
