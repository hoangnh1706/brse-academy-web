"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import { gamificationService } from "@/services/gamificationService";
import { useTranslation } from "@/i18n/locale";

// Never mount the study UI or the microphone frame on a cached login flag alone.
export function RequireSession({ children }: { children: ReactNode }) {
  const tr = useTranslation(),
    router = useRouter(),
    path = usePathname();
  const userId = useAuthStore((s) => s.user?.id);
  const token = useAuthStore((s) => s.token);
  const [verified, setVerified] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const login = () =>
      router.replace("/login?next=" + encodeURIComponent(path));
    // The server snapshot is anonymous until React hydrates the persisted store.
    const session = useAuthStore.getState();
    if (!session.user?.id || !session.token || !session.isAuthenticated) {
      login();
      return;
    }
    if (token !== session.token || userId !== session.user.id) return;
    const check = async () => {
      try {
        // This endpoint is protected by Nest's JwtAuthGuard and returns the account ID.
        const stats = await gamificationService.getStats();
        if (!active) return;
        if (!stats.user_id || stats.user_id !== userId) {
          useAuthStore.getState().logout();
          login();
          return;
        }
        setFailed(false);
        setVerified(token);
      } catch {
        if (active) {
          setVerified(null);
          setFailed(true);
        }
      }
    };
    void check();
    const storage = (e: StorageEvent) => {
      if (e.key !== "auth-storage" && e.key !== null) return;
      let incoming;
      try {
        incoming = JSON.parse(e.newValue || "null")?.state?.token;
      } catch {}
      if (incoming !== token) location.reload();
    };
    const refresh = (e: PageTransitionEvent) => {
      if (e.persisted) void check();
    };
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", refresh);
    return () => {
      active = false;
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", refresh);
    };
  }, [token, userId, path, router]);
  if (failed)
    return (
      <div className="m-auto p-6 text-center" role="alert">
        <p>{tr("Không thể xác minh phiên đăng nhập.")}</p>
        <button className="mt-4 text-primary" onClick={() => location.reload()}>
          {tr("Thử lại")}
        </button>
      </div>
    );
  return verified && verified === token ? children : null;
}
