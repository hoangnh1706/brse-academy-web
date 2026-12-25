"use client";
import { useLocale, useTranslation } from "@/i18n/locale";
import { Brand } from "@/components/shared/Brand";
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const tr = useTranslation(),
    locale = useLocale();

  return (
    <main className="station-auth">
      <section>
        <div className="flex justify-between items-center">
          <Brand />
        </div>
        <div className="auth-copy">
          <small>{tr("CHUYẾN TÀU TIẾNG NHẬT / N5 — N1")}</small>
          <h1>
            {locale === "ja"
              ? "毎日、"
              : tr("Tiếng Nhật") + (locale === "en" ? "," : "")}
            <br />
            <em>
              {locale === "ja" ? "日本語を" : tr("mỗi ngày")}
              <span>{locale === "ja" ? "。" : "."}</span>
            </em>
          </h1>
        </div>
      </section>
      <article>{children}</article>
    </main>
  );
}
