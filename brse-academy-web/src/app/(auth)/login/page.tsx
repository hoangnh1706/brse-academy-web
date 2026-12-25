"use client";
import { useTranslation } from "@/i18n/locale";

import { studyDestination } from "@/lib/studyDestination";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/store/useAuthStore";
import { GoogleSignInButton } from "@/components/shared/GoogleSignInButton";

function subscribe(refresh: () => void) {
  window.addEventListener("popstate", refresh);
  return () => window.removeEventListener("popstate", refresh);
}
export default function LoginPage() {
  const tr = useTranslation();

  const [errorMessage, setErrorMessage] = React.useState("");
  const router = useRouter();
  const destination = React.useSyncExternalStore(
    subscribe,
    studyDestination,
    () => "/dashboard",
  );
  const setAuth = useAuthStore((state) => state.setAuth);
  const [loading, setLoading] = React.useState(false);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);
    try {
      const res = await authService.login({ email, password });
      setAuth(res.user, res.token);
      if (typeof window !== "undefined") {
        localStorage.setItem("token", res.token);
      }
      const nextParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      if (!nextParam && res.user.role === "admin") {
        router.replace("/admin");
      } else {
        router.replace(studyDestination());
      }
    } catch (error) {
      console.error(error);
      setErrorMessage(
        "Đăng nhập thất bại. Vui lòng kiểm tra lại email/mật khẩu.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-in zoom-in-95 duration-500">
      <h3 className="text-2xl font-black text-center mb-2 tracking-tight text-foreground">
        {tr("Chào mừng trở lại!")}
      </h3>
      <p className="text-center text-foreground/60 mb-8">
        {destination === "/study/flashcards"
          ? tr("Đăng nhập để học Flashcards và lưu tiến độ.")
          : destination === "/study/kaiwa"
            ? tr("Đăng nhập để luyện nói với Kaiwa 15m.")
            : tr("Đăng nhập để tiếp tục học.")}
      </p>

      {errorMessage && (
        <p role="alert" className="mb-4 text-danger">
          {tr(errorMessage)}
        </p>
      )}
      <form onSubmit={handleLogin} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1.5">
            {tr("Email hoặc tên đăng nhập")}
          </label>
          <input
            type="text"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={tr("Nhập email hoặc tên đăng nhập...")}
            required
            className="w-full h-12 bg-background border border-border rounded-xl px-4 text-foreground placeholder:text-foreground/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1.5">
            {tr("Mật khẩu")}
          </label>
          <input
            type="password"
            minLength={6}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={tr("Nhập mật khẩu...")}
            required
            className="w-full h-12 bg-background border border-border rounded-xl px-4 text-foreground placeholder:text-foreground/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
          />
        </div>
        <div className="pt-4">
          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-primary hover:brightness-110 text-primary-foreground font-bold text-lg rounded-xl transition-all shadow-[0_4px_0_0_var(--color-primary-border)] hover:shadow-[0_2px_0_0_var(--color-primary-border)] hover:translate-y-[2px] disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? tr("Đang xử lý...") : tr("Đăng nhập")}
          </button>
        </div>
      </form>

      <GoogleSignInButton onError={setErrorMessage} text="signin_with" />

      <div className="mt-8 text-center text-sm text-foreground/60">
        {tr("Chưa có tài khoản?")}{" "}
        <Link
          href={"/register?next=" + encodeURIComponent(destination)}
          className="font-bold text-primary hover:brightness-110 transition-colors"
        >
          {tr("Đăng ký ngay")}
        </Link>
      </div>
    </div>
  );
}
