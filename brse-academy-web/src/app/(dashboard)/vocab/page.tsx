"use client";
import { useTranslation } from "@/i18n/locale";
import { work } from "@/academy/content";
import { Study, useJournal } from "@/academy/state";
import * as React from "react";
import { Input } from "@/components/ui/Input";
import { VocabCard } from "@/components/features/vocab/VocabCard";
import { vocabService } from "@/services/vocabService";
import { Vocab } from "@/types/vocab";
import { Search, Filter } from "lucide-react";

// Older vocabulary rows have no category. Use their Japanese headword to
// group them, keeping server-supplied categories and IDs intact.
const groups: Record<string, string[]> = {
  Infra: ["冗長化", "保守", "運用", "移行", "障害"],
  BrSE: [
    "要件定義",
    "仕様書",
    "納期",
    "設計",
    "見積もり",
    "進捗",
    "納品",
    "詳細設計",
  ],
  Security: ["認証", "権限"],
  Dev: ["実装", "開発", "修正"],
  QA: ["テスト", "バグ", "再現手順"],
};
function catalog(rows: Vocab[]) {
  const data = new Map(rows.map((r) => [r.word, r]));
  for (const term of work.filter((t) => t.level === "IT")) {
    if (!data.has(term.jp))
      data.set(term.jp, {
        id: "library-" + term.jp,
        word: term.jp,
        pronunciation: term.read,
        meaning_vi: term.vi,
        example: term.example,
        language: "ja",
        is_it_term: true,
      });
  }
  return Array.from(data.values(), (v) => ({
    ...v,
    meaning_vi:
      v.word === "来る" && v.meaning_vi === "Đến" ? "Đi đến" : v.meaning_vi,
    category:
      v.category ||
      Object.keys(groups).find((key) => groups[key].includes(v.word)) ||
      (v.is_it_term ? "BrSE" : "Đời sống"),
  }));
}
const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .trim();
export default function VocabPage() {
  const tr = useTranslation();

  const journal = useJournal("it");
  const [vocabs, setVocabs] = React.useState<Vocab[]>([]);
  const [search, setSearch] = React.useState("");
  const [activeFilter, setActiveFilter] = React.useState("Tất cả");
  const [loading, setLoading] = React.useState(true);

  const filters = [
    "Tất cả",
    ...new Set(vocabs.map((v) => v.category).filter((c): c is string => !!c)),
  ];
  const [failed, fail] = React.useState(false);
  React.useEffect(() => {
    vocabService
      .getVocabularies()
      .then((rows) => setVocabs(catalog(rows)))
      .catch(() => {
        fail(true);
        setVocabs(catalog([]));
      })
      .finally(() => setLoading(false));
  }, []);
  const query = normalize(search);
  const filteredVocabs = vocabs.filter((v) => {
    const matchSearch = normalize(
      [
        v.word,
        v.pronunciation,
        v.meaning_vi,
        v.meaning_en,
        v.meaning_ja,
        tr(v.meaning_vi),
      ].join(" "),
    ).includes(query);
    const matchFilter =
      activeFilter === "Tất cả" || v.category === activeFilter;
    return matchSearch && matchFilter;
  });

  return (
    <Study.Provider value={journal}>
      {failed && <p role="alert">{tr("Chỉ hiển thị từ có sẵn trên máy.")}</p>}
      {journal.message && (
        <div
          role="status"
          className="fixed right-4 bottom-5 z-50 rounded-xl bg-foreground text-background px-5 py-3"
        >
          {tr(journal.message)}
        </div>
      )}
      <div className="space-y-10 max-w-6xl mx-auto py-4">
        {/* Search and Filters Bar */}
        <div className="flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center">
          {/* Search */}
          <div className="relative w-full max-w-lg">
            <Input
              placeholder={tr("Tìm 認証, にんしょう, xác thực...")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-full bg-card border-border px-6 py-6 pl-14 text-base shadow-sm focus-visible:ring-1 focus-visible:ring-primary/50"
            />
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-foreground/40 h-5 w-5 pointer-events-none" />
          </div>

          {/* Filters */}
          <div className="flex gap-2 items-center flex-wrap">
            {filters.map((tag) => (
              <button
                key={tag}
                onClick={() => setActiveFilter(tag)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm transition-colors ${
                  activeFilter === tag
                    ? "border border-primary/30 text-primary bg-primary/10 shadow-sm"
                    : "text-foreground/70 hover:text-foreground hover:bg-secondary/20"
                }`}
              >
                {tag === "Tất cả" && <Filter className="w-4 h-4" />} {tr(tag)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredVocabs.map((vocab) => (
              <VocabCard key={vocab.id} vocab={vocab} />
            ))}
            {filteredVocabs.length === 0 && (
              <p className="text-foreground/50 italic col-span-2">
                {tr("Không tìm thấy từ vựng nào.")}
              </p>
            )}
          </div>
        )}
      </div>
    </Study.Provider>
  );
}
