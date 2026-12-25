"use client";
import { useTranslation } from "@/i18n/locale";
import { Navbar } from "@/components/shared/Navbar";
import { Sidebar } from "@/components/shared/Sidebar";
import { RequireSession } from "@/components/shared/RequireSession";
import { useAuthStore } from "@/store/useAuthStore";
import { kaiwaDocument } from "./document";

function PracticeFrame() {
  const account = useAuthStore((s) => s.user?.id);
  const tr = useTranslation();
  if (!account) return null;
  return (
    <iframe
      key={account}
      title={tr("Kaiwa 15m – Luyện nói tiếng Nhật")}
      srcDoc={kaiwaDocument}
      data-account={account}
      allow="microphone 'self'"
      className="block h-[calc(100dvh-4rem)] w-full border-0"
    />
  );
}
export default function KaiwaPage() {
  return (
    <RequireSession>
      <div className="h-dvh overflow-hidden bg-background lg:pl-[96px]">
        <Sidebar />
        <Navbar />
        <PracticeFrame />
      </div>
    </RequireSession>
  );
}
