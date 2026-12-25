"use client";
import { RequireSession } from "@/components/shared/RequireSession";
import Link from "next/link";
import { useTranslation } from "@/i18n/locale";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  FileText,
  ListChecks,
  Mic,
  Target,
} from "lucide-react";
import { FlashcardPreview, AccountLink } from "../study-preview";

const lessons = [
  {
    title: "Ôn trúng tủ N3",
    href: "/learn/n3",
    detail: "Bảng gõ 822 từ & 1.125 câu có chữa",
    icon: Target,
    color: "bg-teal-50 text-teal-700",
  },
  {
    title: "Học theo cấp độ",
    href: "/learn/roadmap",
    detail: "Từ N5 đến N1",
    icon: BookOpen,
    color: "bg-orange-50 text-orange-700",
  },
  {
    title: "Kho từ vựng",
    href: "/vocab",
    detail: "Tra cứu từ và cách đọc",
    icon: BookOpen,
    color: "bg-teal-50 text-teal-700",
  },
  {
    title: "Quiz ôn tập",
    href: "/quiz",
    detail: "Ôn 10 câu đến hạn",
    icon: Target,
    color: "bg-orange-50 text-orange-700",
  },
  {
    title: "Kiểm tra nhanh",
    href: "/study/quiz",
    detail: "Trả lời 5 câu để tích XP",
    icon: ListChecks,
    color: "bg-blue-50 text-blue-700",
  },
  {
    title: "Đọc Spec",
    href: "/specs",
    detail: "Học qua tài liệu dự án",
    icon: FileText,
    color: "bg-violet-50 text-violet-700",
  },
];

export default function StudyPage() {
  const tr = useTranslation();

  return (
    <RequireSession>
      <main className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-8">
            <Link
              href="/"
              className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"
            >
              <AudioLines
                className="rounded-xl bg-[#df4628] p-1.5 text-white"
                size={36}
              />
              BrSEgo
            </Link>
            <AccountLink />
          </div>
        </header>
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-8 sm:py-8">
          <h1 className="mb-5 text-2xl font-bold tracking-tight sm:text-3xl">
            {tr("Học tiếng Nhật")}
          </h1>
          <section className="rounded-3xl study-hero bg-right bg-no-repeat p-5 sm:p-8">
            <h2 className="flex items-center gap-2 text-2xl font-bold">
              <Mic size={24} />
              {tr("Kaiwa 15m")}
            </h2>
            <p className="mt-1 max-w-48 text-sm sm:max-w-none">
              {tr("Luyện nói mỗi ngày từ N5 đến N1")}
            </p>
            <Link
              href="/study/kaiwa"
              className="mt-5 inline-flex items-center gap-3 rounded-full bg-[#df4628] px-5 py-2.5 font-semibold text-white hover:bg-red-700"
            >
              {tr("Luyện nói ngay")} <ArrowRight size={18} />
            </Link>
          </section>
          <div className="mt-5 grid gap-5 md:grid-cols-[1fr_1.15fr]">
            <FlashcardPreview />
            <section>
              <h2 className="mb-3 text-lg font-bold">
                {tr("Học cùng tài khoản")}
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {lessons.map(({ title, href, detail, icon: Icon, color }) => (
                  <Link
                    key={href}
                    href={href}
                    className="rounded-2xl border border-border bg-card p-4 transition hover:border-[#df4628] hover:shadow-sm"
                  >
                    <Icon
                      size={38}
                      className={color + " mb-3 rounded-xl p-2"}
                    />
                    <h3 className="font-bold">{tr(title)}</h3>
                    <p className="mt-1 text-sm text-foreground/75">
                      {tr(detail)}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          </div>
          <footer className="mt-6 flex justify-between border-t border-border pt-4 text-sm text-foreground/75">
            <Link href="/dashboard">{tr("Tiến độ học tập →")}</Link>
            <Link href="/">{tr("Trang chủ ↗")}</Link>
          </footer>
        </div>
      </main>
    </RequireSession>
  );
}
