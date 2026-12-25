"use client";
import { useLocale, useTranslation } from "@/i18n/locale";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, ArrowRight, Clock, Star } from "lucide-react";
import { specService, SpecDocument } from "@/services/specService";
import { Button } from "@/components/ui/Button";

export default function SpecsListPage() {
  const tr = useTranslation(),
    locale = useLocale();

  const [specs, setSpecs] = useState<SpecDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSpecs = async () => {
      try {
        const data = await specService.getAllSpecs();
        setSpecs(data);
      } catch (error) {
        console.error("Error fetching specs:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSpecs();
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-black text-foreground tracking-tight">
          {tr("BrSE Training - Đọc Spec")}
        </h1>
        <p className="text-foreground/60 text-lg">
          {tr(
            "Luyện kỹ năng đọc hiểu tài liệu đặc tả (Spec) trong môi trường IT Nhật Bản.",
          )}
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {specs.map((spec) => (
            <div
              key={spec.id}
              className="bg-card border-2 border-border/50 rounded-3xl p-6 flex flex-col gap-4 hover:border-primary/50 transition-colors gamified-shadow-sm group"
            >
              <div className="flex justify-between items-start">
                <div className="bg-primary/10 text-primary p-3 rounded-2xl">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="flex items-center gap-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 px-3 py-1 rounded-full text-xs font-bold">
                  <Star className="w-3 h-3 fill-current" />
                  {tr(spec.difficulty)}
                </div>
              </div>

              <div className="space-y-1 mt-2">
                <h3 className="font-bold text-xl line-clamp-2">
                  {tr(spec.title)}
                </h3>
                <p className="text-sm text-foreground/50 font-medium">
                  {tr("Loại dự án")} · {spec.project_type}
                </p>
              </div>

              <div className="mt-auto pt-4 flex items-center justify-between border-t border-border/50">
                <div className="flex items-center gap-1 text-xs text-foreground/50 font-medium">
                  <Clock className="w-4 h-4" />
                  {new Date(spec.created_at).toLocaleDateString(locale)}
                </div>
                <Link href={`/specs/${spec.id}`}>
                  <Button
                    variant="primary"
                    size="sm"
                    className="rounded-full gap-2"
                  >
                    {tr("Bắt đầu đọc")} <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}

          {specs.length === 0 && (
            <article className="academy col-span-full">
              <div className="panel stack">
                <small>{tr("Bài đọc mẫu · Đặc tả đăng nhập")}</small>
                <h2 lang="ja">ログイン失敗時のアカウントロック</h2>
                <p lang="ja">
                  パスワードを連続で5回間違えた場合、アカウントを15分間ロックする。ロック中は正しいパスワードを入力してもログインできない。ログインに成功した時点で、失敗回数をリセットする。
                </p>
                <details>
                  <summary className="cursor-pointer font-bold">
                    {tr("Khi nào tài khoản bị khóa và trong bao lâu?")}
                  </summary>
                  <p>
                    {tr(
                      "Nhập sai mật khẩu 5 lần liên tiếp sẽ khóa tài khoản 15 phút. Trong thời gian này, nhập đúng mật khẩu vẫn không đăng nhập được.",
                    )}
                  </p>
                </details>
                <details>
                  <summary className="cursor-pointer font-bold">
                    {tr(
                      "Sai 4 lần, đăng nhập thành công rồi sai thêm 1 lần. Tài khoản có bị khóa?",
                    )}
                  </summary>
                  <p>
                    {tr(
                      "Không. Đăng nhập thành công đặt lại bộ đếm. Sau lần sai cuối, bộ đếm bằng 1.",
                    )}
                  </p>
                </details>
                <details>
                  <summary className="cursor-pointer font-bold">
                    {tr("Điểm nào cần hỏi lại khách hàng?")}
                  </summary>
                  <p lang="ja">
                    ロックが解除された時点で、失敗回数もリセットされますか。
                  </p>
                  <p>
                    {tr(
                      "Khi hết thời gian khóa, hệ thống có đặt lại số lần sai không? Đặc tả chỉ xác nhận trường hợp đăng nhập thành công.",
                    )}
                  </p>
                </details>
                <Link className="text-primary" href="/learn/project">
                  {tr("Luyện xác nhận yêu cầu dự án →")}
                </Link>
              </div>
            </article>
          )}
        </div>
      )}
    </div>
  );
}
