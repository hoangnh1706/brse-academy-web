"use client";
import { useJournal } from "@/academy/state";
import { useTranslation, useLocale } from "@/i18n/locale";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  SplitSquareHorizontal,
  MessageSquareText,
  Star,
  Bot,
  CheckCircle2,
  X,
} from "lucide-react";
import { specService, SpecDocument } from "@/services/specService";
import { vocabService } from "@/services/vocabService";
import { aiService, AiExplanation } from "@/services/aiService";
import { Button } from "@/components/ui/Button";

export default function SpecReaderPage() {
  const tr = useTranslation(),
    locale = useLocale();
  const journal = useJournal("specs");
  const [split, toggleSplit] = useState(true);
  const [saveError, setSaveError] = useState(false);
  const [aiError, setAiError] = useState(false);
  const [custom, askMeaning] = useState(false);
  const [meaning, setMeaning] = useState("");
  const [personal, savedLocally] = useState(false);

  const { id } = useParams();
  const router = useRouter();
  const [spec, setSpec] = useState<SpecDocument | null>(null);
  const [loading, setLoading] = useState(true);

  // Harnessing & AI State
  const [selection, setSelection] = useState<{
    text: string;
    context: string;
    top: number;
    left: number;
  } | null>(null);
  const [isHarnessing, setIsHarnessing] = useState(false);
  const [harnessSuccess, setHarnessSuccess] = useState(false);

  // AI Sidebar State
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<AiExplanation | null>(
    null,
  );

  // Handle Text Selection
  const handleSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.toString().trim().length > 0) {
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      // Only show if selection is Japanese text (basic check)
      const text = sel.toString().trim();
      if (!/[\u3040-\u30ff\u3400-\u9fff]/.test(text) || text.length > 255) {
        setSelection(null);
        return;
      }
      const context =
        spec?.content_jp
          .split(/\r?\n/)
          .find((line) => line.includes(text))
          ?.slice(0, 1200) || text;
      setSaveError(false);
      askMeaning(false);
      setMeaning("");
      savedLocally(false);
      setSelection({
        text,
        context,
        top: Math.max(68, rect.top - 74), // Position above the text
        left: Math.max(
          Math.min(innerWidth / 2, 170),
          Math.min(
            innerWidth - Math.min(innerWidth / 2, 170),
            rect.left + rect.width / 2,
          ),
        ), // Center relative to selection
      });
      setHarnessSuccess(false);
    } else {
      setSelection(null);
    }
  };

  // Click outside to clear selection
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      // If clicking inside the popover, do nothing
      if ((e.target as HTMLElement).closest(".harness-popover")) return;
      setSelection(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function savePersonal(jp: string, example: string, vi: string) {
    const card = {
      jp: jp,
      example: example,
      read: "",
      tag: "Tự tạo",
      vi: vi,
      level: "IT",
      due: 0,
      interval: 0,
    };
    journal.patch({
      deck: [
        card,
        ...journal.s.deck.filter(
          (e) => !(e.jp === card.jp && e.vi === card.vi),
        ),
      ],
    });
  }
  const handleHarnessVocab = async () => {
    if (!selection || !spec) return;
    setIsHarnessing(true);
    try {
      setSaveError(false);
      if (custom) {
        if (!meaning.trim()) return;
        savePersonal(selection.text, selection.context, meaning.trim());
        savedLocally(true);
      } else {
        const found = (await vocabService.getVocabularies(selection.text)).find(
          (v) => v.word === selection.text,
        );
        if (!found) {
          askMeaning(true);
          return;
        }
        await vocabService.saveFromSpec({
          word: selection.text,
          example: selection.context,
        });
      }
      setHarnessSuccess(true);
      setTimeout(
        () => setSelection((prev) => (prev === selection ? null : prev)),
        2000,
      );
    } catch {
      setSaveError(true);
    } finally {
      setIsHarnessing(false);
    }
  };

  const handleAskAI = async () => {
    if (!selection) return;
    setIsAiOpen(true);
    setAiError(false);
    setIsAiLoading(true);
    setAiExplanation(null);
    try {
      const response = await aiService.explainSpecTerm(
        selection.text,
        selection.context,
        locale,
      );
      setAiExplanation(response);
    } catch {
      setAiError(true);
    } finally {
      setIsAiLoading(false);
      setSelection(null); // Hide the popup
    }
  };

  useEffect(() => {
    if (!id) return;
    if (
      typeof id !== "string" ||
      !/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(
        id,
      )
    ) {
      queueMicrotask(() => setLoading(false));
      return;
    }
    const fetchSpec = async () => {
      try {
        const data = await specService.getSpecById(id as string);
        setSpec(data);
      } catch (error) {
        console.error("Error fetching spec:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSpec();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!spec) {
    return (
      <div className="text-center py-20 text-foreground/60 font-medium">
        {tr("Không tìm thấy tài liệu.")}
      </div>
    );
  }

  return (
    <div className="relative md:h-[calc(100dvh-8rem)] flex flex-col animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-wrap gap-3 items-center justify-between pb-6 border-b border-border/50 shrink-0">
        <div className="flex items-center gap-4">
          <button
            aria-label={tr("Đọc Spec")}
            onClick={() => router.push("/specs")}
            className="p-2 hover:bg-border/50 rounded-full transition-colors text-foreground/70 hover:text-foreground"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {tr(spec.title)}
            </h1>
            <div className="flex gap-2 mt-1">
              <span className="text-xs font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                {spec.project_type}
              </span>
              <span className="text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full">
                {tr(spec.difficulty)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            className="gap-2 rounded-2xl"
            aria-pressed={split}
            onClick={() => toggleSplit(!split)}
          >
            <SplitSquareHorizontal className="w-4 h-4" />
            {split ? tr("Ẩn bản dịch") : tr("Chia đôi màn hình")}
          </Button>
          <Button
            variant="primary"
            className="gap-2 rounded-2xl"
            onClick={() => setIsAiOpen(true)}
          >
            <MessageSquareText className="w-4 h-4" />
            {tr("Hỏi AI")}
          </Button>
        </div>
      </div>

      {/* Reader Content - Split View */}
      <div
        className={
          "flex-1 grid grid-cols-1 gap-6 mt-6 min-h-0 " +
          (split ? "md:grid-cols-2" : "")
        }
      >
        {/* Japanese Side */}
        <div className="bg-card border-2 border-border/50 rounded-3xl overflow-hidden flex flex-col">
          <div className="bg-slate-100 dark:bg-slate-900 px-6 py-3 border-b-2 border-border/50 font-bold flex items-center gap-2 text-foreground/80">
            <span className="text-lg">🇯🇵</span> {tr("Tiếng Nhật (Bản gốc)")}
          </div>
          <div
            className="p-6 overflow-y-auto flex-1 text-base leading-loose whitespace-pre-wrap font-medium relative"
            onMouseUp={handleSelection}
            onTouchEnd={() => setTimeout(handleSelection, 150)}
          >
            {spec.content_jp}
          </div>
        </div>

        {split && (
          <div className="bg-card border-2 border-border/50 rounded-3xl overflow-hidden flex flex-col">
            <div className="bg-slate-100 dark:bg-slate-900 px-6 py-3 border-b-2 border-border/50 font-bold flex items-center gap-2 text-foreground/80">
              <span className="text-lg">🇻🇳</span> {tr("Tiếng Việt (Bản dịch)")}
            </div>
            <div className="p-6 overflow-y-auto flex-1 text-base leading-loose whitespace-pre-wrap font-medium text-foreground/80">
              {spec.content_vi}
            </div>
          </div>
        )}
      </div>

      {/* Floating Harness Action Bar */}
      {selection && (
        <div
          className="harness-popover fixed z-50 max-w-[96vw] flex items-center gap-1 bg-card border-2 border-border shadow-2xl rounded-2xl p-1 animate-in fade-in zoom-in-95 duration-200"
          style={{
            top: `${selection.top}px`,
            left: `${selection.left}px`,
            transform: "translateX(-50%)",
          }}
        >
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-card border-b-2 border-r-2 border-border rotate-45"></div>

          {harnessSuccess ? (
            <div className="flex items-center gap-2 px-4 py-2 text-emerald-500 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />{" "}
              {personal
                ? tr("Đã lưu vào sổ tay và thẻ cá nhân")
                : tr("Đã lưu vào Flashcard!")}
            </div>
          ) : custom ? (
            <form
              className="flex flex-wrap items-center p-2 gap-2 max-w-80"
              onSubmit={(e) => {
                e.preventDefault();
                void handleHarnessVocab();
              }}
            >
              <label className="text-sm w-full">
                {tr("Từ mới · Lưu vào thẻ cá nhân")}
                <input
                  autoFocus
                  className="block w-full border border-border rounded-xl p-2 mt-2"
                  required
                  maxLength={300}
                  value={meaning}
                  placeholder={tr("Nghĩa hoặc ghi chú")}
                  onChange={(e) => setMeaning(e.target.value)}
                />
              </label>
              <button
                type="submit"
                className="font-bold text-primary"
                disabled={isHarnessing}
              >
                {tr("Lưu")}
              </button>
            </form>
          ) : (
            <>
              {saveError && (
                <span role="alert">{tr("Chưa lưu được thẻ.")}</span>
              )}
              <button
                onClick={handleHarnessVocab}
                disabled={isHarnessing}
                className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-amber-500/10 text-amber-500 font-bold text-sm transition-colors"
              >
                {isHarnessing ? (
                  <div className="animate-spin h-4 w-4 border-2 border-amber-500 border-t-transparent rounded-full" />
                ) : (
                  <Star className="w-4 h-4" />
                )}
                {tr("Lưu Flashcard")}
              </button>
              <div className="w-px h-6 bg-border mx-1"></div>
              <button
                onClick={handleAskAI}
                className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-purple-500/10 text-purple-400 font-bold text-sm transition-colors"
              >
                <Bot className="w-4 h-4" /> {tr("Dịch & Giải thích")}
              </button>
            </>
          )}
        </div>
      )}
      {/* AI Assistant Sidebar (Overlay) */}
      {isAiOpen && (
        <div className="absolute top-0 right-0 h-full w-full max-w-[400px] bg-card border-l border-border shadow-2xl z-40 flex flex-col animate-in slide-in-from-right-10 duration-300">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-2 text-primary font-bold">
              <Bot className="w-5 h-5" /> {tr("Trợ lý học tập")}
            </div>
            <button
              aria-label={tr("Đóng")}
              onClick={() => setIsAiOpen(false)}
              className="p-2 hover:bg-secondary rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {isAiLoading ? (
              <div className="flex flex-col items-center justify-center h-40 gap-4 text-foreground/50">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                <p className="animate-pulse font-medium">
                  {tr("Đang phân tích ngữ cảnh Spec...")}
                </p>
              </div>
            ) : aiError ? (
              <p role="alert">
                {tr(
                  "Chưa kết nối được trợ lý. Bạn có thể dùng mục Phân tích câu trên thiết bị.",
                )}
              </p>
            ) : aiExplanation ? (
              <div className="space-y-6">
                <div className="bg-secondary/30 p-4 rounded-2xl border border-border/50">
                  <h3 className="text-2xl font-black text-foreground mb-1">
                    {aiExplanation.term}
                  </h3>
                  <p className="text-primary font-bold">
                    {aiExplanation.explanation.romaji}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex gap-2">
                    <span className="font-bold w-24 text-foreground/70 shrink-0">
                      {tr("Nghĩa VN:")}
                    </span>
                    <span className="font-medium text-emerald-500">
                      {aiExplanation.explanation.meaning_vi}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-bold w-24 text-foreground/70 shrink-0">
                      {tr("Nghĩa EN:")}
                    </span>
                    <span className="font-medium">
                      {aiExplanation.explanation.meaning_en}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-bold w-24 text-foreground/70 shrink-0">
                      {tr("Loại từ:")}
                    </span>
                    <span className="font-medium bg-secondary px-2 py-0.5 rounded text-sm">
                      {aiExplanation.explanation.grammar_structure}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-foreground/80 flex items-center gap-2">
                    <MessageSquareText className="w-4 h-4" />{" "}
                    {tr("Giải thích ngữ cảnh IT")}
                  </h4>
                  <p className="text-sm leading-relaxed text-foreground/70 bg-card p-4 rounded-2xl border border-border">
                    {aiExplanation.explanation.technical_context}
                  </p>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-foreground/80 flex items-center gap-2">
                    <SplitSquareHorizontal className="w-4 h-4" />{" "}
                    {tr("Ví dụ thực tế")}
                  </h4>
                  <p className="text-sm leading-relaxed text-foreground/70 bg-card p-4 rounded-2xl border border-border">
                    {aiExplanation.explanation.example_usage}
                  </p>
                </div>

                <Button
                  className="w-full rounded-xl gap-2 mt-4"
                  onClick={() =>
                    savePersonal(
                      aiExplanation.term,
                      aiExplanation.context,
                      aiExplanation.explanation.meaning_vi,
                    )
                  }
                  disabled={journal.s.deck.some(
                    (e) =>
                      e.jp === aiExplanation.term &&
                      e.vi === aiExplanation.explanation.meaning_vi,
                  )}
                >
                  <Star className="w-4 h-4" />{" "}
                  {journal.s.deck.some(
                    (e) =>
                      e.jp === aiExplanation.term &&
                      e.vi === aiExplanation.explanation.meaning_vi,
                  )
                    ? tr("Đã lưu")
                    : tr("Lưu vào thẻ cá nhân")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4 text-foreground/60 p-4">
                <div className="w-16 h-16 bg-secondary/50 rounded-full flex items-center justify-center mb-2">
                  <Bot className="w-8 h-8 text-primary/70" />
                </div>
                <h3 className="font-bold text-lg text-foreground/80">
                  {tr("Xin chào, tôi là AI Assistant!")}
                </h3>
                <p className="text-sm">
                  {tr("Hãy")} <b>{tr("bôi đen (highlight)")}</b>{" "}
                  {tr(
                    "bất kỳ từ vựng hoặc đoạn văn bản tiếng Nhật nào bên phần tài liệu gốc.",
                  )}
                </p>
                <p className="text-sm">
                  {tr("Sau đó chọn")} <b>{tr('"Dịch & Giải thích"')}</b>{" "}
                  {tr(
                    "để tôi phân tích ngữ pháp và giải thích ngữ cảnh IT cho bạn nhé!",
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
