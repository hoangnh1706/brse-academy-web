"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/store/useAuthStore";
import { studyDestination } from "@/lib/studyDestination";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: Record<string, unknown>,
          ) => void;
        };
      };
    };
  }
}

export function GoogleSignInButton({
  onError,
  text = "signin_with",
}: {
  onError: (msg: string) => void;
  text?: "signin_with" | "signup_with" | "continue_with";
}) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const btnRef = React.useRef<HTMLDivElement>(null);
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    const init = () => {
      if (cancelled || !window.google?.accounts?.id || !btnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response.credential) {
            onError("Không nhận được mã xác thực từ Google.");
            return;
          }
          try {
            setBusy(true);
            onError("");
            const res = await authService.googleLogin(response.credential);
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
          } catch {
            onError("Đăng nhập Google thất bại. Vui lòng thử lại.");
          } finally {
            setBusy(false);
          }
        },
      });
      btnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(btnRef.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text,
        width: 340,
        locale: "vi",
      });
    };

    if (window.google?.accounts?.id) {
      init();
      return () => {
        cancelled = true;
      };
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existing) {
      existing.addEventListener("load", init);
      return () => {
        cancelled = true;
        existing.removeEventListener("load", init);
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = init;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [clientId, onError, router, setAuth, text]);

  if (!clientId) {
    return null;
  }

  return (
    <div className="mt-5">
      <div className="relative flex items-center justify-center mb-4">
        <div className="border-t border-border w-full" />
        <span className="bg-card px-3 text-xs text-foreground/55 uppercase font-semibold shrink-0">
          Hoặc
        </span>
        <div className="border-t border-border w-full" />
      </div>
      <div
        ref={btnRef}
        className={`flex justify-center ${busy ? "opacity-60 pointer-events-none" : ""}`}
      />
    </div>
  );
}
